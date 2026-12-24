import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  PROTECTED_SLAB_LIMIT,
  calculateApplianceMonthlyKwh,
  calculateDailyBurnRate,
  calculateSafeDailyAllowance,
  calculateUnits,
  estimateBillPKR,
  getShieldStatus,
  projectSlabCrossing,
} from '../utils/tariffCalc';
import {
  createApplianceApi,
  deleteApplianceApi,
  fetchAppliances,
  fetchLatestReadingApi,
  fetchSolarForecast,
  fetchSolarLogs,
  saveReadingApi,
} from '../services/api';
import { useAuth } from './AuthContext';

const EMPTY_STATE = {
  prevReading: null,
  currentReading: null,
  billingDay: 1,
  billingCycleDays: 30,
  appliances: [],
  solarData: null, // { systemKw, generatedTodayKwh, usedTodayKwh, forecast, lastSynced }
  lastMeterScan: null,
  lastScanDate: null,
};

const EnergyContext = createContext(null);

export function EnergyProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [state, setState] = useState(EMPTY_STATE);
  const [loadingData, setLoadingData] = useState(false);

  // Fetch user-specific data from backend when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;

    const controller = new AbortController();

    async function loadUserEnergyData() {
      setLoadingData(true);
      try {
        const [readingRes, appliancesRes, solarRes] = await Promise.allSettled([
          fetchLatestReadingApi(controller.signal),
          fetchAppliances(controller.signal),
          fetchSolarLogs(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setState(() => {
          const next = { ...EMPTY_STATE };

          if (readingRes.status === 'fulfilled' && readingRes.value?.reading) {
            const r = readingRes.value.reading;
            next.currentReading = Number(r.readingKwh);
            next.prevReading = Number(r.prevReading) || 0;
            next.billingDay = Number(r.billingDay) || 1;
            next.lastScanDate = r.createdAt || null;
          }

          if (
            appliancesRes.status === 'fulfilled' &&
            Array.isArray(appliancesRes.value?.appliances)
          ) {
            next.appliances = appliancesRes.value.appliances.map((item) => ({
              id: item._id || item.id,
              name: item.name,
              watts: Number(item.watts),
              hoursPerDay: Number(item.hoursPerDay),
              quantity: Number(item.quantity) || 1,
            }));
          }

          if (
            solarRes.status === 'fulfilled' &&
            Array.isArray(solarRes.value?.logs) &&
            solarRes.value.logs.length > 0
          ) {
            const latest = solarRes.value.logs[0];
            next.solarData = {
              systemKw: Number(latest.systemKw),
              generatedTodayKwh: Number(latest.generatedToday) || 0,
              usedTodayKwh: Number(latest.usedToday) || 0,
              forecast: [],
              lastSynced: null,
            };
          }

          return next;
        });

        // If user has a solar system configured, immediately load the 7-day Open-Meteo Karachi forecast
        if (
          solarRes.status === 'fulfilled' &&
          Array.isArray(solarRes.value?.logs) &&
          solarRes.value.logs.length > 0
        ) {
          const kw = Number(solarRes.value.logs[0].systemKw);
          try {
            const forecastRes = await fetchSolarForecast(kw, 0.8, controller.signal);
            const list = forecastRes?.forecast || [];
            if (list.length > 0 && !controller.signal.aborted) {
              const mapped = list.map((item) => {
                const d = new Date(item.date);
                return {
                  day: Number.isNaN(d.getTime())
                    ? item.date
                    : d.toLocaleDateString('en-US', { weekday: 'short' }),
                  date: Number.isNaN(d.getTime())
                    ? item.date
                    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  kwh: item.predictedKwh,
                  predictedKwh: item.predictedKwh,
                  cloudCover: item.cloudCover,
                  radiationSum: item.radiationSum,
                  rainMm: item.rainMm,
                  rainProb: item.rainProb,
                  condition: item.condition,
                  icon: item.icon,
                };
              });
              setState((prev) =>
                prev.solarData
                  ? {
                      ...prev,
                      solarData: {
                        ...prev.solarData,
                        forecast: mapped,
                        lastSynced: new Date().toISOString(),
                      },
                    }
                  : prev
              );
            }
          } catch {
            // SolarHub can retry on demand
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingData(false);
        }
      }
    }

    loadUserEnergyData();
    return () => controller.abort();
  }, [isAuthenticated, user?.id]);

  const activeState = isAuthenticated ? state : EMPTY_STATE;

  const metrics = useMemo(() => {
    const hasReading =
      activeState.currentReading !== null && activeState.prevReading !== null;

    const totalApplianceMonthlyKwh = activeState.appliances.reduce((sum, item) => {
      return sum + calculateApplianceMonthlyKwh(item.watts, item.hoursPerDay, item.quantity);
    }, 0);

    if (!hasReading) {
      return {
        hasReading: false,
        unitsUsed: 0,
        daysElapsed: activeState.billingDay || 1,
        daysRemaining: Math.max(
          1,
          activeState.billingCycleDays - (activeState.billingDay || 1)
        ),
        burnRate: 0,
        safeDailyAllowance: 0,
        estimatedBill: 0,
        projectedBill: 0,
        status: 'safe',
        crossing: {
          willCross: false,
          alreadyCrossed: false,
          daysUntilCross: Infinity,
          projectedEndUnits: 0,
          label: 'No reading',
        },
        remainingToSlab: PROTECTED_SLAB_LIMIT,
        totalApplianceMonthlyKwh: Math.round(totalApplianceMonthlyKwh * 10) / 10,
        slabLimit: PROTECTED_SLAB_LIMIT,
      };
    }

    const unitsUsed = calculateUnits(activeState.currentReading, activeState.prevReading);
    const daysElapsed = Math.min(
      activeState.billingCycleDays,
      Math.max(1, activeState.billingDay)
    );
    const daysRemaining = Math.max(1, activeState.billingCycleDays - daysElapsed);
    const burnRate = calculateDailyBurnRate(unitsUsed, daysElapsed);
    const safeDailyAllowance = calculateSafeDailyAllowance(
      unitsUsed,
      daysRemaining,
      PROTECTED_SLAB_LIMIT
    );
    const estimatedBill = estimateBillPKR(unitsUsed);
    const status = getShieldStatus(unitsUsed, PROTECTED_SLAB_LIMIT);
    const crossing = projectSlabCrossing(
      unitsUsed,
      burnRate,
      daysRemaining,
      PROTECTED_SLAB_LIMIT
    );
    const projectedBill = estimateBillPKR(crossing.projectedEndUnits);

    return {
      hasReading: true,
      unitsUsed,
      daysElapsed,
      daysRemaining,
      burnRate,
      safeDailyAllowance,
      estimatedBill,
      projectedBill,
      status,
      crossing,
      remainingToSlab: Math.max(0, PROTECTED_SLAB_LIMIT - unitsUsed),
      totalApplianceMonthlyKwh: Math.round(totalApplianceMonthlyKwh * 10) / 10,
      slabLimit: PROTECTED_SLAB_LIMIT,
    };
  }, [activeState]);

  const updateMeterReading = async (
    newCurrentReading,
    source = 'manual',
    overridePrevReading,
    overrideBillingDay
  ) => {
    const parsed = Number(newCurrentReading);
    if (Number.isNaN(parsed) || parsed < 0) return;

    const prevVal =
      overridePrevReading !== undefined
        ? Number(overridePrevReading) || 0
        : state.prevReading ?? 0;
    const dayVal =
      overrideBillingDay !== undefined
        ? Math.min(31, Math.max(1, Number(overrideBillingDay) || 1))
        : state.billingDay || 1;
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      currentReading: parsed,
      prevReading: prevVal,
      billingDay: dayVal,
      lastScanDate: nowIso,
      lastMeterScan: {
        reading: parsed,
        source,
        timestamp: nowIso,
      },
    }));

    if (source === 'manual') {
      try {
        await saveReadingApi({
          readingKwh: parsed,
          prevReading: prevVal,
          billingDay: dayVal,
          source: 'manual',
        });
      } catch {
        // Keep state responsive if offline
      }
    }
  };

  const addAppliance = async ({ name, watts, hoursPerDay, quantity = 1 }) => {
    const payload = {
      name: name.trim(),
      watts: Number(watts) || 0,
      hoursPerDay: Number(hoursPerDay) || 0,
      quantity: Math.max(1, Number(quantity) || 1),
    };

    const data = await createApplianceApi(payload);
    const saved = data?.appliance;
    const newItem = {
      id: saved?._id || saved?.id || `app-${Date.now()}`,
      ...payload,
    };
    setState((prev) => ({
      ...prev,
      appliances: [newItem, ...prev.appliances],
    }));
  };

  const deleteAppliance = async (id) => {
    setState((prev) => ({
      ...prev,
      appliances: prev.appliances.filter((item) => item.id !== id),
    }));

    if (id && !String(id).startsWith('local-')) {
      try {
        await deleteApplianceApi(id);
      } catch {
        // Ignore network errors on delete
      }
    }
  };

  const setSolarCapacityKw = (kw) => {
    const newKw = Math.max(0.5, Math.min(50, Number(kw) || 1));
    setState((prev) => {
      if (!prev.solarData) {
        return {
          ...prev,
          solarData: {
            systemKw: newKw,
            generatedTodayKwh: 0,
            usedTodayKwh: 0,
            forecast: [],
            lastSynced: null,
          },
        };
      }
      const ratio = newKw / (prev.solarData.systemKw || newKw);
      return {
        ...prev,
        solarData: {
          ...prev.solarData,
          systemKw: newKw,
          generatedTodayKwh: Math.round(prev.solarData.generatedTodayKwh * ratio * 10) / 10,
          forecast: prev.solarData.forecast.map((d) => ({
            ...d,
            kwh: Math.round(d.kwh * ratio * 10) / 10,
          })),
        },
      };
    });
  };

  const updateSolarForecast = (forecast, generatedTodayKwh) => {
    setState((prev) => ({
      ...prev,
      solarData: {
        systemKw: prev.solarData?.systemKw ?? 5,
        usedTodayKwh: prev.solarData?.usedTodayKwh ?? 0,
        generatedTodayKwh:
          generatedTodayKwh !== undefined
            ? generatedTodayKwh
            : prev.solarData?.generatedTodayKwh ?? 0,
        forecast,
        lastSynced: new Date().toISOString(),
      },
    }));
  };

  const updateSolarUsage = ({ generatedTodayKwh, usedTodayKwh }) => {
    setState((prev) => ({
      ...prev,
      solarData: {
        systemKw: prev.solarData?.systemKw ?? 5,
        forecast: prev.solarData?.forecast ?? [],
        lastSynced: prev.solarData?.lastSynced ?? null,
        generatedTodayKwh:
          generatedTodayKwh !== undefined
            ? Number(generatedTodayKwh)
            : prev.solarData?.generatedTodayKwh ?? 0,
        usedTodayKwh:
          usedTodayKwh !== undefined
            ? Number(usedTodayKwh)
            : prev.solarData?.usedTodayKwh ?? 0,
      },
    }));
  };

  const value = {
    ...activeState,
    loadingData,
    metrics,
    updateMeterReading,
    addAppliance,
    deleteAppliance,
    setSolarCapacityKw,
    updateSolarForecast,
    updateSolarUsage,
  };

  return <EnergyContext.Provider value={value}>{children}</EnergyContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useEnergy() {
  const ctx = useContext(EnergyContext);
  if (!ctx) {
    throw new Error('useAuth/useEnergy must be used within EnergyProvider');
  }
  return ctx;
}
