var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/db/realtimeBus.ts
import { EventEmitter } from "node:events";
var FawleshoRealtimeBus, realtimeBus;
var init_realtimeBus = __esm({
  "src/db/realtimeBus.ts"() {
    FawleshoRealtimeBus = class extends EventEmitter {
      constructor() {
        super(...arguments);
        this.clients = /* @__PURE__ */ new Set();
      }
      addClient(res) {
        this.clients.add(res);
        const keepAlive = setInterval(() => {
          try {
            res.write(": keepalive\n\n");
          } catch {
            clearInterval(keepAlive);
            this.clients.delete(res);
          }
        }, 2e4);
        return () => {
          clearInterval(keepAlive);
          this.clients.delete(res);
        };
      }
      publish(payload) {
        const event = {
          ...payload,
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        };
        this.emit("mutation", event);
        const serialized = `event: mutation
data: ${JSON.stringify(event)}

`;
        for (const client2 of this.clients) {
          try {
            client2.write(serialized);
          } catch {
            this.clients.delete(client2);
          }
        }
      }
      get clientCount() {
        return this.clients.size;
      }
    };
    realtimeBus = new FawleshoRealtimeBus();
  }
});

// src/db/seedData.ts
function getTodayEAT() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(/* @__PURE__ */ new Date());
}
function formatEatTime(date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Addis_Ababa",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}
function computeArrivalWindowEAT(waitMinutes) {
  const now = Date.now();
  const start = new Date(now + Math.max(2, waitMinutes - 5) * 6e4);
  const end = new Date(now + (waitMinutes + 10) * 6e4);
  return `${formatEatTime(start)} - ${formatEatTime(end)} EAT`;
}
function buildSeedDrivers(todayEAT) {
  return [
    {
      id: "drv-01",
      userId: "seed-drv-01",
      fullName: "Abebe Bekele",
      phoneNumber: "+251911482910",
      plateNumber: "ET-3-B48291",
      vehicleType: "SEDAN",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-02",
      userId: "seed-drv-02",
      fullName: "Dawit Tadesse",
      phoneNumber: "+251916704221",
      plateNumber: "ET-3-A19204",
      vehicleType: "SEDAN",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-03",
      userId: "seed-drv-03",
      fullName: "Mekonnen Alemu",
      phoneNumber: "+251922315884",
      plateNumber: "ET-2-C77310",
      vehicleType: "MINIBUS",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-04",
      userId: "seed-drv-04",
      fullName: "Tigist Haile",
      phoneNumber: "+251913559042",
      plateNumber: "ET-3-A66125",
      vehicleType: "SEDAN",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-05",
      userId: "seed-drv-05",
      fullName: "Yonas Girma",
      phoneNumber: "+251912883117",
      plateNumber: "ET-1-B30498",
      vehicleType: "BAJAJ",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-06",
      userId: "seed-drv-06",
      fullName: "Bereket Tesfaye",
      phoneNumber: "+251916209533",
      plateNumber: "ET-3-B90512",
      vehicleType: "SUV_PICKUP",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-07",
      userId: "seed-drv-07",
      fullName: "Selamawit Kebede",
      phoneNumber: "+251911940772",
      plateNumber: "ET-2-A51803",
      vehicleType: "SEDAN",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-08",
      userId: "seed-drv-08",
      fullName: "Getachew Desta",
      phoneNumber: "+251914612340",
      plateNumber: "ET-3-C41289",
      vehicleType: "MINIBUS",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-09",
      userId: "seed-drv-09",
      fullName: "Samuel Worku",
      phoneNumber: "+251916832019",
      plateNumber: "ET-3-B22417",
      vehicleType: "SEDAN",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-10",
      userId: "seed-drv-10",
      fullName: "Hanna Assefa",
      phoneNumber: "+251921440618",
      plateNumber: "ET-2-B84920",
      vehicleType: "SEDAN",
      dailyRefillCount: 0,
      lastRefillDate: null,
      isDailyLocked: false,
      coordinatorOverrideActive: false,
      lastRefillStationName: null,
      lastRefillReceiptCode: null,
      onboardingCompleted: true,
      status: "ACTIVE"
    },
    {
      id: "drv-11",
      userId: "seed-drv-11",
      fullName: "Tewodros Mulugeta",
      phoneNumber: "+251911307495",
      plateNumber: "ET-3-A73011",
      vehicleType: "SEDAN",
      dailyRefillCount: 1,
      lastRefillDate: todayEAT,
      isDailyLocked: true,
      coordinatorOverrideActive: false,
      lastRefillStationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      lastRefillReceiptCode: `FOL-${todayEAT.replace(/-/g, "").slice(-4)}-39`,
      onboardingCompleted: true,
      status: "DAILY_LOCKED"
    },
    {
      id: "drv-12",
      userId: "seed-drv-12",
      fullName: "Kifle Lemma",
      phoneNumber: "+251913778214",
      plateNumber: "ET-3-B55091",
      vehicleType: "SUV_PICKUP",
      dailyRefillCount: 1,
      lastRefillDate: todayEAT,
      isDailyLocked: true,
      coordinatorOverrideActive: false,
      lastRefillStationName: "OLA Energy Awassa Tikurwuha",
      lastRefillReceiptCode: `FOL-${todayEAT.replace(/-/g, "").slice(-4)}-24`,
      onboardingCompleted: true,
      status: "DAILY_LOCKED"
    },
    {
      id: "drv-13",
      userId: "seed-drv-13",
      fullName: "Elias Shiferaw",
      phoneNumber: "+251918104662",
      plateNumber: "ET-1-A91234",
      vehicleType: "BAJAJ",
      dailyRefillCount: 1,
      lastRefillDate: todayEAT,
      isDailyLocked: true,
      coordinatorOverrideActive: false,
      lastRefillStationName: "NOC Gas Station",
      lastRefillReceiptCode: `FOL-${todayEAT.replace(/-/g, "").slice(-4)}-31`,
      onboardingCompleted: true,
      status: "DAILY_LOCKED"
    },
    {
      id: "drv-14",
      userId: "seed-drv-14",
      fullName: "Binyam Negash",
      phoneNumber: "+251916592840",
      plateNumber: "ET-3-C18245",
      vehicleType: "MINIBUS",
      dailyRefillCount: 1,
      lastRefillDate: todayEAT,
      isDailyLocked: true,
      coordinatorOverrideActive: false,
      lastRefillStationName: "TotalEnergies Awassa Piassa Service Station",
      lastRefillReceiptCode: `FOL-${todayEAT.replace(/-/g, "").slice(-4)}-16`,
      onboardingCompleted: true,
      status: "DAILY_LOCKED"
    }
  ];
}
function buildSeedTickets(todayEAT) {
  const now = Date.now();
  const min = (m) => new Date(now - m * 6e4);
  return [
    {
      id: "tkt-101",
      ticketNumber: "#Q-041",
      queueNumber: 41,
      driverId: "drv-01",
      userId: "seed-drv-01",
      driverName: "Abebe Bekele",
      plateNumber: "ET-3-B48291",
      phoneNumber: "+251911482910",
      stationId: "station-01",
      stationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      stationArea: "Menaheria",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 4,
      currentServingNumber: 41,
      quotaDateEat: todayEAT,
      status: "REFUELING",
      arrivalWindow: "10:30 - 10:45 EAT",
      createdAt: min(32),
      checkedInAt: min(6),
      completedAt: null
    },
    {
      id: "tkt-102",
      ticketNumber: "#Q-042",
      queueNumber: 42,
      driverId: "drv-02",
      userId: "seed-drv-02",
      driverName: "Dawit Tadesse",
      plateNumber: "ET-3-A19204",
      phoneNumber: "+251916704221",
      stationId: "station-01",
      stationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      stationArea: "Menaheria",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 8,
      currentServingNumber: 41,
      quotaDateEat: todayEAT,
      status: "CHECKED_IN",
      arrivalWindow: "10:40 - 10:55 EAT",
      createdAt: min(26),
      checkedInAt: min(3),
      completedAt: null
    },
    {
      id: "tkt-103",
      ticketNumber: "#Q-043",
      queueNumber: 43,
      driverId: "drv-03",
      userId: "seed-drv-03",
      driverName: "Mekonnen Alemu",
      plateNumber: "ET-2-C77310",
      phoneNumber: "+251922315884",
      stationId: "station-01",
      stationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      stationArea: "Menaheria",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 12,
      currentServingNumber: 41,
      quotaDateEat: todayEAT,
      status: "CALLED",
      arrivalWindow: "10:45 - 11:00 EAT",
      createdAt: min(21),
      checkedInAt: null,
      completedAt: null
    },
    {
      id: "tkt-104",
      ticketNumber: "#Q-044",
      queueNumber: 44,
      driverId: "drv-04",
      userId: "seed-drv-04",
      driverName: "Tigist Haile",
      plateNumber: "ET-3-A66125",
      phoneNumber: "+251913559042",
      stationId: "station-01",
      stationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      stationArea: "Menaheria",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 16,
      currentServingNumber: 41,
      quotaDateEat: todayEAT,
      status: "WAITING",
      arrivalWindow: "10:55 - 11:10 EAT",
      createdAt: min(14),
      checkedInAt: null,
      completedAt: null
    },
    {
      id: "tkt-105",
      ticketNumber: "#Q-045",
      queueNumber: 45,
      driverId: "drv-05",
      userId: "seed-drv-05",
      driverName: "Yonas Girma",
      plateNumber: "ET-1-B30498",
      phoneNumber: "+251912883117",
      stationId: "station-01",
      stationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      stationArea: "Menaheria",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 20,
      currentServingNumber: 41,
      quotaDateEat: todayEAT,
      status: "WAITING",
      arrivalWindow: "11:00 - 11:15 EAT",
      createdAt: min(9),
      checkedInAt: null,
      completedAt: null
    },
    {
      id: "tkt-106",
      ticketNumber: "#Q-046",
      queueNumber: 46,
      driverId: "drv-06",
      userId: "seed-drv-06",
      driverName: "Bereket Tesfaye",
      plateNumber: "ET-3-B90512",
      phoneNumber: "+251916209533",
      stationId: "station-01",
      stationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      stationArea: "Menaheria",
      fuelType: "DIESEL",
      estimatedWaitMinutes: 24,
      currentServingNumber: 41,
      quotaDateEat: todayEAT,
      status: "WAITING",
      arrivalWindow: "11:05 - 11:20 EAT",
      createdAt: min(4),
      checkedInAt: null,
      completedAt: null
    },
    {
      id: "tkt-201",
      ticketNumber: "#Q-018",
      queueNumber: 18,
      driverId: "drv-07",
      userId: "seed-drv-07",
      driverName: "Selamawit Kebede",
      plateNumber: "ET-2-A51803",
      phoneNumber: "+251911940772",
      stationId: "station-02",
      stationName: "TotalEnergies Awassa Piassa Service Station",
      stationArea: "Piassa",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 5,
      currentServingNumber: 18,
      quotaDateEat: todayEAT,
      status: "CALLED",
      arrivalWindow: "10:45 - 11:00 EAT",
      createdAt: min(19),
      checkedInAt: null,
      completedAt: null
    },
    {
      id: "tkt-202",
      ticketNumber: "#Q-019",
      queueNumber: 19,
      driverId: "drv-08",
      userId: "seed-drv-08",
      driverName: "Getachew Desta",
      plateNumber: "ET-3-C41289",
      phoneNumber: "+251914612340",
      stationId: "station-02",
      stationName: "TotalEnergies Awassa Piassa Service Station",
      stationArea: "Piassa",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 10,
      currentServingNumber: 18,
      quotaDateEat: todayEAT,
      status: "WAITING",
      arrivalWindow: "10:55 - 11:10 EAT",
      createdAt: min(11),
      checkedInAt: null,
      completedAt: null
    },
    {
      id: "tkt-301",
      ticketNumber: "#Q-027",
      queueNumber: 27,
      driverId: "drv-09",
      userId: "seed-drv-09",
      driverName: "Samuel Worku",
      plateNumber: "ET-3-B22417",
      phoneNumber: "+251916832019",
      stationId: "station-06",
      stationName: "OLA Energy Awassa Tikurwuha",
      stationArea: "Tikurwuha",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 4,
      currentServingNumber: 27,
      quotaDateEat: todayEAT,
      status: "CHECKED_IN",
      arrivalWindow: "10:40 - 10:55 EAT",
      createdAt: min(22),
      checkedInAt: min(2),
      completedAt: null
    },
    {
      id: "tkt-302",
      ticketNumber: "#Q-033",
      queueNumber: 33,
      driverId: "drv-10",
      userId: "seed-drv-10",
      driverName: "Hanna Assefa",
      plateNumber: "ET-2-B84920",
      phoneNumber: "+251921440618",
      stationId: "station-12",
      stationName: "NOC Gas Station",
      stationArea: "Main Road",
      fuelType: "BENZINE",
      estimatedWaitMinutes: 4,
      currentServingNumber: 33,
      quotaDateEat: todayEAT,
      status: "WAITING",
      arrivalWindow: "10:55 - 11:10 EAT",
      createdAt: min(8),
      checkedInAt: null,
      completedAt: null
    }
  ];
}
function buildSeedRefillLogs(todayEAT) {
  const now = Date.now();
  const min = (m) => new Date(now - m * 6e4);
  const dateCompact = todayEAT.replace(/-/g, "").slice(-4);
  return [
    {
      id: "log-01",
      driverId: "drv-11",
      userId: "seed-drv-11",
      plateNumber: "ET-3-A73011",
      stationId: "station-01",
      stationName: "TotalEnergies Awassa Menaheria Akabai Service Station",
      ticketNumber: "#Q-039",
      receiptCode: `FOL-${dateCompact}-39`,
      fuelType: "BENZINE",
      litersEstimate: 35,
      refillDateEAT: todayEAT,
      verifiedByCoordinator: "Amanuel Tesfaye",
      overrideReason: null,
      isOverride: false,
      timestamp: min(44)
    },
    {
      id: "log-02",
      driverId: "drv-12",
      userId: "seed-drv-12",
      plateNumber: "ET-3-B55091",
      stationId: "station-06",
      stationName: "OLA Energy Awassa Tikurwuha",
      ticketNumber: "#Q-024",
      receiptCode: `FOL-${dateCompact}-24`,
      fuelType: "BENZINE",
      litersEstimate: 65,
      refillDateEAT: todayEAT,
      verifiedByCoordinator: "Bethlehem Tadesse",
      overrideReason: null,
      isOverride: false,
      timestamp: min(68)
    },
    {
      id: "log-03",
      driverId: "drv-13",
      userId: "seed-drv-13",
      plateNumber: "ET-1-A91234",
      stationId: "station-12",
      stationName: "NOC Gas Station",
      ticketNumber: "#Q-031",
      receiptCode: `FOL-${dateCompact}-31`,
      fuelType: "BENZINE",
      litersEstimate: 10,
      refillDateEAT: todayEAT,
      verifiedByCoordinator: "Tamagn Melaku",
      overrideReason: null,
      isOverride: false,
      timestamp: min(92)
    },
    {
      id: "log-04",
      driverId: "drv-14",
      userId: "seed-drv-14",
      plateNumber: "ET-3-C18245",
      stationId: "station-02",
      stationName: "TotalEnergies Awassa Piassa Service Station",
      ticketNumber: "#Q-016",
      receiptCode: `FOL-${dateCompact}-16`,
      fuelType: "BENZINE",
      litersEstimate: 55,
      refillDateEAT: todayEAT,
      verifiedByCoordinator: "Dawit Bekele",
      overrideReason: null,
      isOverride: false,
      timestamp: min(115)
    }
  ];
}
var HAWASSA_STATIONS_SEED;
var init_seedData = __esm({
  "src/db/seedData.ts"() {
    HAWASSA_STATIONS_SEED = [
      {
        id: "station-01",
        name: "TotalEnergies Awassa Menaheria Akabai Service Station",
        brand: "TotalEnergies",
        brandCode: "TOTAL_ENERGIES",
        area: "Menaheria",
        landmark: "Menaheria area, near A8 road",
        plusCode: "2FRW+4G Hawassa",
        latitude: 7.0562,
        longitude: 38.4815,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 6,
        currentServingNumber: "#Q-041",
        currentServingSeq: 41,
        nextTicketNumber: 47,
        estimatedWaitMinutes: 24,
        maxQueueCapacity: 45,
        minutesPerCar: 4,
        coordinatorNote: "Stay clear of A8 main junction until your ticket is called."
      },
      {
        id: "station-02",
        name: "TotalEnergies Awassa Piassa Service Station",
        brand: "TotalEnergies",
        brandCode: "TOTAL_ENERGIES",
        area: "Piassa",
        landmark: "Piassa Street area",
        plusCode: "3F3X+9M Hawassa",
        latitude: 7.0504,
        longitude: 38.4765,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "LIMITED",
        activeQueueCount: 2,
        currentServingNumber: "#Q-018",
        currentServingSeq: 18,
        nextTicketNumber: 20,
        estimatedWaitMinutes: 10,
        maxQueueCapacity: 35,
        minutesPerCar: 5,
        coordinatorNote: "Piassa side-lane staging active; no double-parking."
      },
      {
        id: "station-03",
        name: "TotalEnergies Awassa University Road Service Station",
        brand: "TotalEnergies",
        brandCode: "TOTAL_ENERGIES",
        area: "University Road",
        landmark: "University Road area",
        plusCode: "2GX5+8P Hawassa",
        latitude: 7.0518,
        longitude: 38.4932,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 0,
        currentServingNumber: "#Q-012",
        currentServingSeq: 12,
        nextTicketNumber: 13,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 40,
        minutesPerCar: 4,
        coordinatorNote: null
      },
      {
        id: "station-04",
        name: "Total Awassa Dilla Road S/S Service Station",
        brand: "TotalEnergies",
        brandCode: "TOTAL_ENERGIES",
        area: "Dilla Road",
        landmark: "Towards Dilla road",
        plusCode: "2FQX+2J Hawassa",
        latitude: 7.0245,
        longitude: 38.4782,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 0,
        currentServingNumber: "#Q-009",
        currentServingSeq: 9,
        nextTicketNumber: 10,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 40,
        minutesPerCar: 4,
        coordinatorNote: null
      },
      {
        id: "station-05",
        name: "Total Energies Hawassa Mobil",
        brand: "TotalEnergies",
        brandCode: "TOTAL_ENERGIES",
        area: "Main Road",
        landmark: "Hawassa Mobil Junction (3F7J+PMW)",
        plusCode: "3F7J+PMW",
        latitude: 7.0643,
        longitude: 38.4817,
        twentyFourHours: false,
        isOpen: false,
        stationStatus: "CLOSED",
        fuelStatus: "OUT_OF_STOCK",
        activeQueueCount: 0,
        currentServingNumber: null,
        currentServingSeq: 1,
        nextTicketNumber: 1,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 30,
        minutesPerCar: 4,
        coordinatorNote: "Awaiting tanker delivery."
      },
      {
        id: "station-06",
        name: "OLA Energy Awassa Tikurwuha",
        brand: "OLA Energy",
        brandCode: "OLA_ENERGY",
        area: "Tikurwuha",
        landmark: "Tikurwuha area (24h)",
        plusCode: "3G9R+4C Hawassa",
        latitude: 7.0815,
        longitude: 38.474,
        twentyFourHours: true,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 1,
        currentServingNumber: "#Q-027",
        currentServingSeq: 27,
        nextTicketNumber: 28,
        estimatedWaitMinutes: 4,
        maxQueueCapacity: 50,
        minutesPerCar: 4,
        coordinatorNote: "24-hour highway pumps open; fast flow."
      },
      {
        id: "station-07",
        name: "Olibiya",
        brand: "OLA Energy / Oilibya",
        brandCode: "OLA_ENERGY",
        area: "Main Road",
        landmark: "Main Road area (24h)",
        plusCode: "3F5M+7Q Hawassa",
        latitude: 7.0468,
        longitude: 38.4795,
        twentyFourHours: true,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "LIMITED",
        activeQueueCount: 0,
        currentServingNumber: "#Q-014",
        currentServingSeq: 14,
        nextTicketNumber: 15,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 35,
        minutesPerCar: 5,
        coordinatorNote: null
      },
      {
        id: "station-08",
        name: "Yetebaberut Beherawi Petroleum \u2014 Location 1",
        brand: "Yetebaberut (YBP)",
        brandCode: "YETEBABERUT",
        area: "Atote",
        landmark: "Hawassa Industrial Corridor (2GF2+995)",
        plusCode: "2GF2+995",
        latitude: 7.0234,
        longitude: 38.5009,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 0,
        currentServingNumber: "#Q-006",
        currentServingSeq: 6,
        nextTicketNumber: 7,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 40,
        minutesPerCar: 4,
        coordinatorNote: null
      },
      {
        id: "station-09",
        name: "Yetebaberut Beherawi Petroleum \u2014 Location 2",
        brand: "Yetebaberut (YBP)",
        brandCode: "YETEBABERUT",
        area: "Tabor",
        landmark: "North Hawassa Arterial (3FPP+CVH)",
        plusCode: "3FPP+CVH",
        latitude: 7.0861,
        longitude: 38.4872,
        twentyFourHours: false,
        isOpen: false,
        stationStatus: "CLOSED",
        fuelStatus: "OUT_OF_STOCK",
        activeQueueCount: 0,
        currentServingNumber: null,
        currentServingSeq: 1,
        nextTicketNumber: 1,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 35,
        minutesPerCar: 4,
        coordinatorNote: "Out of benzine stock."
      },
      {
        id: "station-10",
        name: "Gomeju Gas Station \u2014 Location 1",
        brand: "Gomeju Oil",
        brandCode: "GOMEJU",
        area: "Tabor",
        landmark: "Tabor Sub-City Junction (2FMX+Q8)",
        plusCode: "2FMX+Q8",
        latitude: 7.0344,
        longitude: 38.4983,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 0,
        currentServingNumber: "#Q-011",
        currentServingSeq: 11,
        nextTicketNumber: 12,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 30,
        minutesPerCar: 4,
        coordinatorNote: null
      },
      {
        id: "station-11",
        name: "Gomeju Gas Station \u2014 Location 2",
        brand: "Gomeju Oil",
        brandCode: "GOMEJU",
        area: "Atote",
        landmark: "Adare / Atote Road Corridor (2GF2+W67)",
        plusCode: "2GF2+W67",
        latitude: 7.0248,
        longitude: 38.5006,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "LIMITED",
        activeQueueCount: 0,
        currentServingNumber: "#Q-004",
        currentServingSeq: 4,
        nextTicketNumber: 5,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 25,
        minutesPerCar: 6,
        coordinatorNote: null
      },
      {
        id: "station-12",
        name: "NOC Gas Station",
        brand: "NOC Ethiopia",
        brandCode: "NOC",
        area: "Main Road",
        landmark: "Hawassa Central Main Highway",
        plusCode: "3F6P+2K Hawassa",
        latitude: 7.0432,
        longitude: 38.4841,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 1,
        currentServingNumber: "#Q-033",
        currentServingSeq: 33,
        nextTicketNumber: 34,
        estimatedWaitMinutes: 4,
        maxQueueCapacity: 45,
        minutesPerCar: 4,
        coordinatorNote: null
      },
      {
        id: "station-13",
        name: "Habesha Gas Station",
        brand: "Habesha Petroleum",
        brandCode: "HABESHA",
        area: "Piassa",
        landmark: "Hayik Dar / Central East (3F3V+89P)",
        plusCode: "3F3V+89P",
        latitude: 7.0533,
        longitude: 38.4934,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "AVAILABLE",
        activeQueueCount: 0,
        currentServingNumber: "#Q-008",
        currentServingSeq: 8,
        nextTicketNumber: 9,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 30,
        minutesPerCar: 4,
        coordinatorNote: null
      },
      {
        id: "station-14",
        name: "TAF Oil Ethiopia / \u1273\u134D \u12A6\u12ED\u120D \u12A2\u1275\u12EE\u1335\u12EB",
        brand: "TAF Oil",
        brandCode: "TAF_OIL",
        area: "University Road",
        landmark: "Menaheria South Ring / University Corridor (3F4V+V96)",
        plusCode: "3F4V+V96",
        latitude: 7.0572,
        longitude: 38.4934,
        twentyFourHours: false,
        isOpen: true,
        stationStatus: "OPEN",
        fuelStatus: "LIMITED",
        activeQueueCount: 0,
        currentServingNumber: "#Q-005",
        currentServingSeq: 5,
        nextTicketNumber: 6,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 30,
        minutesPerCar: 5,
        coordinatorNote: "Limited Benzine allocation; keep side road clear."
      },
      {
        id: "station-15",
        name: "Global Oil",
        brand: "Global Oil",
        brandCode: "GLOBAL_OIL",
        area: "Menaheria",
        landmark: "Misrak Sub-City North Corridor (3FFQ+VPF)",
        plusCode: "3FFQ+VPF",
        latitude: 7.0747,
        longitude: 38.4893,
        twentyFourHours: false,
        isOpen: false,
        stationStatus: "CLOSED",
        fuelStatus: "OUT_OF_STOCK",
        activeQueueCount: 0,
        currentServingNumber: null,
        currentServingSeq: 1,
        nextTicketNumber: 1,
        estimatedWaitMinutes: 0,
        maxQueueCapacity: 25,
        minutesPerCar: 5,
        coordinatorNote: "Closed pending delivery."
      }
    ];
  }
});

// src/db/sqliteStore.ts
var sqliteStore_exports = {};
__export(sqliteStore_exports, {
  sqliteStore: () => sqliteStore
});
import crypto2 from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
function getDbFilePath() {
  const configured = process.env.FAWLESHO_SQLITE_PATH?.trim();
  if (configured) return path.resolve(configured);
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), "fawlesho-shared.sqlite");
  }
  return path.resolve(process.cwd(), "data", "fawlesho-shared.sqlite");
}
function getDb() {
  if (!sqliteDb) {
    const require2 = createRequire(import.meta.url);
    const { DatabaseSync: SqliteDatabaseSync } = require2("node:sqlite");
    const dbPath = getDbFilePath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    sqliteDb = new SqliteDatabaseSync(dbPath);
    sqliteDb.exec("PRAGMA journal_mode = WAL;");
    sqliteDb.exec("PRAGMA foreign_keys = ON;");
  }
  return sqliteDb;
}
function ensureSchemaAndSeed() {
  const db = getDb();
  if (initialized) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS coordinator_users (
      uid TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT NOT NULL DEFAULT 'Station Coordinator',
      badge_or_phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'CITY_SUPERVISOR',
      assigned_station_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      brand_code TEXT NOT NULL,
      area TEXT NOT NULL,
      landmark TEXT NOT NULL DEFAULT '',
      plus_code TEXT NOT NULL,
      latitude REAL NOT NULL DEFAULT 7.0504,
      longitude REAL NOT NULL DEFAULT 38.4815,
      twenty_four_hours INTEGER NOT NULL DEFAULT 0,
      is_open INTEGER NOT NULL DEFAULT 1,
      station_status TEXT NOT NULL DEFAULT 'OPEN',
      fuel_status TEXT NOT NULL DEFAULT 'AVAILABLE',
      active_queue_count INTEGER NOT NULL DEFAULT 0,
      current_serving_number TEXT,
      current_serving_seq INTEGER NOT NULL DEFAULT 1,
      next_ticket_number INTEGER NOT NULL DEFAULT 1,
      estimated_wait_minutes INTEGER NOT NULL DEFAULT 0,
      max_queue_capacity INTEGER NOT NULL DEFAULT 40,
      minutes_per_car INTEGER NOT NULL DEFAULT 4,
      coordinator_note TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE,
      full_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      plate_number TEXT NOT NULL,
      vehicle_type TEXT NOT NULL DEFAULT 'SEDAN',
      daily_refill_count INTEGER NOT NULL DEFAULT 0,
      last_refill_date TEXT,
      is_daily_locked INTEGER NOT NULL DEFAULT 0,
      coordinator_override_active INTEGER NOT NULL DEFAULT 0,
      last_refill_station_name TEXT,
      last_refill_receipt_code TEXT,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS queue_tickets (
      id TEXT PRIMARY KEY,
      ticket_number TEXT NOT NULL,
      queue_number INTEGER NOT NULL DEFAULT 1,
      driver_id TEXT NOT NULL,
      user_id TEXT,
      driver_name TEXT NOT NULL,
      plate_number TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      station_id TEXT NOT NULL,
      station_name TEXT NOT NULL DEFAULT '',
      station_area TEXT NOT NULL DEFAULT '',
      fuel_type TEXT NOT NULL DEFAULT 'BENZINE',
      estimated_wait_minutes INTEGER NOT NULL DEFAULT 0,
      current_serving_number INTEGER NOT NULL DEFAULT 1,
      quota_date_eat TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'WAITING',
      arrival_window TEXT NOT NULL,
      created_at TEXT NOT NULL,
      checked_in_at TEXT,
      completed_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS refill_logs (
      id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      user_id TEXT,
      plate_number TEXT NOT NULL,
      station_id TEXT NOT NULL,
      station_name TEXT NOT NULL,
      ticket_number TEXT NOT NULL,
      receipt_code TEXT NOT NULL,
      fuel_type TEXT NOT NULL DEFAULT 'BENZINE',
      liters_estimate INTEGER NOT NULL DEFAULT 35,
      refill_date_eat TEXT NOT NULL,
      verified_by_coordinator TEXT NOT NULL,
      override_reason TEXT,
      is_override INTEGER NOT NULL DEFAULT 0,
      timestamp TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS issue_reports (
      id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      user_id TEXT,
      plate_number TEXT NOT NULL,
      station_id TEXT NOT NULL,
      station_name TEXT NOT NULL,
      category TEXT NOT NULL,
      notes TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SUBMITTED',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT 'COORDINATOR',
      summary TEXT NOT NULL DEFAULT '',
      station_id TEXT NOT NULL,
      ticket_id TEXT,
      driver_id TEXT,
      payload TEXT NOT NULL,
      timestamp TEXT NOT NULL
    );
  `);
  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM stations").get();
  if (countRow.cnt === 0) {
    const todayEAT = getTodayEAT();
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    db.exec("BEGIN IMMEDIATE");
    try {
      const insertStation = db.prepare(`
        INSERT INTO stations (
          id, name, brand, brand_code, area, landmark, plus_code, latitude, longitude,
          twenty_four_hours, is_open, station_status, fuel_status, active_queue_count,
          current_serving_number, current_serving_seq, next_ticket_number,
          estimated_wait_minutes, max_queue_capacity, minutes_per_car, coordinator_note, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const s of HAWASSA_STATIONS_SEED) {
        insertStation.run(
          s.id,
          s.name,
          s.brand,
          s.brandCode,
          s.area,
          s.landmark,
          s.plusCode,
          s.latitude,
          s.longitude,
          s.twentyFourHours ? 1 : 0,
          s.isOpen ? 1 : 0,
          s.stationStatus,
          s.fuelStatus,
          s.activeQueueCount,
          s.currentServingNumber,
          s.currentServingSeq,
          s.nextTicketNumber,
          s.estimatedWaitMinutes,
          s.maxQueueCapacity,
          s.minutesPerCar,
          s.coordinatorNote,
          nowIso
        );
      }
      const insertDriver = db.prepare(`
        INSERT INTO drivers (
          id, user_id, full_name, phone_number, plate_number, vehicle_type,
          daily_refill_count, last_refill_date, is_daily_locked, coordinator_override_active,
          last_refill_station_name, last_refill_receipt_code, onboarding_completed, status,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const d of buildSeedDrivers(todayEAT)) {
        insertDriver.run(
          d.id,
          d.userId,
          d.fullName,
          d.phoneNumber,
          d.plateNumber,
          d.vehicleType,
          d.dailyRefillCount,
          d.lastRefillDate,
          d.isDailyLocked ? 1 : 0,
          d.coordinatorOverrideActive ? 1 : 0,
          d.lastRefillStationName,
          d.lastRefillReceiptCode,
          d.onboardingCompleted ? 1 : 0,
          d.status,
          nowIso,
          nowIso
        );
      }
      const insertTicket = db.prepare(`
        INSERT INTO queue_tickets (
          id, ticket_number, queue_number, driver_id, user_id, driver_name, plate_number,
          phone_number, station_id, station_name, station_area, fuel_type,
          estimated_wait_minutes, current_serving_number, quota_date_eat, status,
          arrival_window, created_at, checked_in_at, completed_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const t of buildSeedTickets(todayEAT)) {
        insertTicket.run(
          t.id,
          t.ticketNumber,
          t.queueNumber,
          t.driverId,
          t.userId,
          t.driverName,
          t.plateNumber,
          t.phoneNumber,
          t.stationId,
          t.stationName,
          t.stationArea,
          t.fuelType,
          t.estimatedWaitMinutes,
          t.currentServingNumber,
          t.quotaDateEat,
          t.status,
          t.arrivalWindow,
          t.createdAt.toISOString(),
          t.checkedInAt ? t.checkedInAt.toISOString() : null,
          t.completedAt ? t.completedAt.toISOString() : null,
          nowIso
        );
      }
      const insertLog = db.prepare(`
        INSERT INTO refill_logs (
          id, driver_id, user_id, plate_number, station_id, station_name, ticket_number,
          receipt_code, fuel_type, liters_estimate, refill_date_eat, verified_by_coordinator,
          override_reason, is_override, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const l of buildSeedRefillLogs(todayEAT)) {
        insertLog.run(
          l.id,
          l.driverId,
          l.userId,
          l.plateNumber,
          l.stationId,
          l.stationName,
          l.ticketNumber,
          l.receiptCode,
          l.fuelType,
          l.litersEstimate,
          l.refillDateEAT,
          l.verifiedByCoordinator,
          l.overrideReason,
          l.isOverride ? 1 : 0,
          l.timestamp.toISOString()
        );
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
  initialized = true;
  return db;
}
function mapStationRow(row) {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: String(row.brand),
    brandCode: String(row.brand_code),
    area: String(row.area),
    landmark: String(row.landmark ?? ""),
    plusCode: String(row.plus_code ?? ""),
    latitude: Number(row.latitude ?? 7.0504),
    longitude: Number(row.longitude ?? 38.4815),
    twentyFourHours: Boolean(row.twenty_four_hours),
    isOpen: Boolean(row.is_open),
    stationStatus: row.station_status || (row.is_open ? "OPEN" : "CLOSED"),
    fuelStatus: row.fuel_status,
    activeQueueCount: Number(row.active_queue_count ?? 0),
    currentServingNumber: row.current_serving_number ? String(row.current_serving_number) : null,
    currentServingSeq: Number(row.current_serving_seq ?? 1),
    nextTicketNumber: Number(row.next_ticket_number ?? 1),
    estimatedWaitMinutes: Number(row.estimated_wait_minutes ?? 0),
    maxQueueCapacity: Number(row.max_queue_capacity ?? 40),
    minutesPerCar: Number(row.minutes_per_car ?? 4),
    coordinatorNote: row.coordinator_note ? String(row.coordinator_note) : null,
    updatedAt: String(row.updated_at)
  };
}
function normalizeDailyResetForRow(db, row) {
  const todayEAT = getTodayEAT();
  const isLocked = Boolean(row.is_daily_locked);
  const lastDate = row.last_refill_date ? String(row.last_refill_date) : null;
  if (isLocked && lastDate && lastDate !== todayEAT) {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare(`
      UPDATE drivers
      SET daily_refill_count = 0,
          is_daily_locked = 0,
          coordinator_override_active = 0,
          status = CASE WHEN status = 'SUSPENDED' THEN 'SUSPENDED' ELSE 'ACTIVE' END,
          updated_at = ?
      WHERE id = ?
    `).run(nowIso, String(row.id));
    return {
      ...row,
      daily_refill_count: 0,
      is_daily_locked: 0,
      coordinator_override_active: 0,
      status: row.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
      updated_at: nowIso
    };
  }
  return row;
}
function mapDriverRow(row) {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : void 0,
    fullName: String(row.full_name),
    phoneNumber: String(row.phone_number),
    plateNumber: String(row.plate_number),
    vehicleType: row.vehicle_type || "SEDAN",
    dailyRefillCount: Number(row.daily_refill_count ?? 0),
    lastRefillDate: row.last_refill_date ? String(row.last_refill_date) : null,
    isDailyLocked: Boolean(row.is_daily_locked),
    coordinatorOverrideActive: Boolean(row.coordinator_override_active),
    lastRefillStationName: row.last_refill_station_name ? String(row.last_refill_station_name) : null,
    lastRefillReceiptCode: row.last_refill_receipt_code ? String(row.last_refill_receipt_code) : null,
    onboardingCompleted: Boolean(row.onboarding_completed),
    status: row.status,
    createdAt: row.created_at ? String(row.created_at) : void 0,
    updatedAt: row.updated_at ? String(row.updated_at) : void 0
  };
}
function mapTicketRow(row) {
  return {
    id: String(row.id),
    ticketNumber: String(row.ticket_number),
    queueNumber: Number(row.queue_number ?? 1),
    driverId: String(row.driver_id),
    userId: row.user_id ? String(row.user_id) : void 0,
    driverName: String(row.driver_name),
    plateNumber: String(row.plate_number),
    phoneNumber: String(row.phone_number),
    stationId: String(row.station_id),
    stationName: String(row.station_name ?? ""),
    stationArea: String(row.station_area ?? ""),
    fuelType: row.fuel_type || "BENZINE",
    estimatedWaitMinutes: Number(row.estimated_wait_minutes ?? 0),
    currentServingNumber: Number(row.current_serving_number ?? 1),
    quotaDateEat: String(row.quota_date_eat ?? getTodayEAT()),
    status: row.status,
    arrivalWindow: String(row.arrival_window),
    createdAt: String(row.created_at),
    checkedInAt: row.checked_in_at ? String(row.checked_in_at) : null,
    completedAt: row.completed_at ? String(row.completed_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : void 0
  };
}
function mapRefillLogRow(row) {
  return {
    id: String(row.id),
    driverId: String(row.driver_id),
    userId: row.user_id ? String(row.user_id) : void 0,
    plateNumber: String(row.plate_number),
    driverName: row.driver_name ? String(row.driver_name) : void 0,
    phoneNumber: row.phone_number ? String(row.phone_number) : void 0,
    stationId: String(row.station_id),
    stationName: String(row.station_name),
    ticketNumber: String(row.ticket_number),
    receiptCode: row.receipt_code ? String(row.receipt_code) : void 0,
    fuelType: row.fuel_type || "BENZINE",
    litersEstimate: Number(row.liters_estimate ?? 35),
    refillDateEAT: String(row.refill_date_eat),
    verifiedByCoordinator: String(row.verified_by_coordinator),
    overrideReason: row.override_reason ? String(row.override_reason) : null,
    isOverride: Boolean(row.is_override),
    timestamp: String(row.timestamp)
  };
}
function mapSyncEventRow(row) {
  let payload = {};
  try {
    payload = JSON.parse(String(row.payload || "{}"));
  } catch {
    payload = {};
  }
  return {
    id: String(row.id),
    type: String(row.type),
    actor: row.actor || "COORDINATOR",
    summary: String(row.summary ?? ""),
    stationId: String(row.station_id),
    ticketId: row.ticket_id ? String(row.ticket_id) : null,
    driverId: row.driver_id ? String(row.driver_id) : null,
    payload,
    timestamp: String(row.timestamp)
  };
}
function mapIssueReportRow(row) {
  return {
    id: String(row.id),
    driverId: String(row.driver_id),
    userId: row.user_id ? String(row.user_id) : void 0,
    plateNumber: String(row.plate_number),
    stationId: String(row.station_id),
    stationName: String(row.station_name),
    category: row.category,
    notes: String(row.notes),
    status: row.status || "SUBMITTED",
    createdAt: String(row.created_at)
  };
}
function emitSyncEventRecord(db, params) {
  const id = `evt-${crypto2.randomUUID()}`;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  db.prepare(`
    INSERT INTO sync_events (id, type, actor, summary, station_id, ticket_id, driver_id, payload, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.type,
    params.actor,
    params.summary,
    params.stationId,
    params.ticketId ?? null,
    params.driverId ?? null,
    JSON.stringify(params.payload),
    nowIso
  );
}
function recalculateStationStats(db, stationId) {
  const stationRaw = db.prepare("SELECT * FROM stations WHERE id = ? LIMIT 1").get(stationId);
  if (!stationRaw) return null;
  const activeRows = db.prepare(
    `SELECT * FROM queue_tickets WHERE station_id = ? AND status IN ('WAITING','CALLED','CHECKED_IN','REFUELING') ORDER BY created_at ASC`
  ).all(stationId);
  const activeCount = activeRows.length;
  const serving = activeRows.find((t) => t.status === "REFUELING") ?? activeRows.find((t) => t.status === "CHECKED_IN") ?? activeRows.find((t) => t.status === "CALLED") ?? null;
  const isOpen = Boolean(stationRaw.is_open);
  const minutesPerCar = Number(stationRaw.minutes_per_car ?? 4);
  const estimatedWaitMinutes = isOpen ? activeCount * minutesPerCar : 0;
  const servingNumber = serving ? String(serving.ticket_number) : stationRaw.current_serving_number ? String(stationRaw.current_serving_number) : null;
  const servingSeq = serving ? Number(serving.queue_number) : Number(stationRaw.current_serving_seq ?? 1);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  db.prepare(`
    UPDATE stations
    SET active_queue_count = ?,
        current_serving_number = ?,
        current_serving_seq = ?,
        estimated_wait_minutes = ?,
        updated_at = ?
    WHERE id = ?
  `).run(activeCount, servingNumber, servingSeq, estimatedWaitMinutes, nowIso, stationId);
  const updatedRaw = db.prepare("SELECT * FROM stations WHERE id = ? LIMIT 1").get(stationId);
  return mapStationRow(updatedRaw);
}
function checkPlateOrDriverDailyLock(db, driverId, plateNumber, todayEAT) {
  const normalizedPlate = plateNumber.trim().toUpperCase();
  const matchingDrivers = db.prepare(
    `SELECT * FROM drivers WHERE id = ? OR UPPER(TRIM(plate_number)) = ?`
  ).all(driverId, normalizedPlate);
  for (const raw of matchingDrivers) {
    const normalized = normalizeDailyResetForRow(db, raw);
    if (Boolean(normalized.is_daily_locked) && String(normalized.last_refill_date || "") === todayEAT) {
      return {
        locked: true,
        reason: `Daily quota blocked: ${normalizedPlate} already refueled today (${todayEAT}). Use Coordinator Emergency Override if authorized.`
      };
    }
  }
  return { locked: false };
}
var VEHICLE_LITERS2, sqliteDb, initialized, sqliteStore;
var init_sqliteStore = __esm({
  "src/db/sqliteStore.ts"() {
    init_realtimeBus();
    init_seedData();
    VEHICLE_LITERS2 = {
      SEDAN: 35,
      BAJAJ: 10,
      MINIBUS: 55,
      SUV_PICKUP: 65,
      TRUCK: 120,
      MOTORCYCLE: 8
    };
    sqliteDb = null;
    initialized = false;
    sqliteStore = {
      async ensureSeeded() {
        ensureSchemaAndSeed();
      },
      async getOrCreateCoordinatorUser(uid, email, displayName) {
        const db = ensureSchemaAndSeed();
        const existing = db.prepare("SELECT * FROM coordinator_users WHERE uid = ? LIMIT 1").get(uid);
        if (existing) {
          return {
            uid: String(existing.uid),
            email: String(existing.email),
            fullName: String(existing.full_name),
            badgeOrPhone: String(existing.badge_or_phone),
            role: existing.role,
            assignedStationId: existing.assigned_station_id ? String(existing.assigned_station_id) : null
          };
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const fullName = displayName?.trim() || email.split("@")[0] || "Coordinator";
        db.prepare(`
      INSERT INTO coordinator_users (uid, email, full_name, badge_or_phone, role, assigned_station_id, created_at, updated_at)
      VALUES (?, ?, ?, '', 'CITY_SUPERVISOR', NULL, ?, ?)
    `).run(uid, email, fullName, nowIso, nowIso);
        return {
          uid,
          email,
          fullName,
          badgeOrPhone: "",
          role: "CITY_SUPERVISOR",
          assignedStationId: null
        };
      },
      async updateCoordinatorProfile(uid, input) {
        const db = ensureSchemaAndSeed();
        const assigned = input.role === "CITY_SUPERVISOR" ? null : input.assignedStationId;
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        db.prepare(`
      UPDATE coordinator_users
      SET full_name = ?, badge_or_phone = ?, role = ?, assigned_station_id = ?, updated_at = ?
      WHERE uid = ?
    `).run(input.fullName, input.badgeOrPhone, input.role, assigned, nowIso, uid);
        const row = db.prepare("SELECT * FROM coordinator_users WHERE uid = ? LIMIT 1").get(uid);
        return {
          uid: String(row.uid),
          email: String(row.email),
          fullName: String(row.full_name),
          badgeOrPhone: String(row.badge_or_phone),
          role: row.role,
          assignedStationId: row.assigned_station_id ? String(row.assigned_station_id) : null
        };
      },
      async listStations() {
        const db = ensureSchemaAndSeed();
        const rows = db.prepare("SELECT * FROM stations ORDER BY id ASC").all();
        return rows.map(mapStationRow);
      },
      async updateStationControls(stationId, patch, coordinatorName) {
        const db = ensureSchemaAndSeed();
        const existingRaw = db.prepare("SELECT * FROM stations WHERE id = ? LIMIT 1").get(stationId);
        if (!existingRaw) return null;
        const nextIsOpen = patch.isOpen !== void 0 ? patch.isOpen : patch.stationStatus !== void 0 ? patch.stationStatus === "OPEN" : Boolean(existingRaw.is_open);
        const nextStationStatus = patch.stationStatus ?? (nextIsOpen ? "OPEN" : "CLOSED");
        const nextFuelStatus = patch.fuelStatus ?? existingRaw.fuel_status;
        const nextMaxCap = patch.maxQueueCapacity ?? Number(existingRaw.max_queue_capacity);
        const nextMinPerCar = patch.minutesPerCar ?? Number(existingRaw.minutes_per_car);
        const activeCount = Number(existingRaw.active_queue_count ?? 0);
        const nextEstimatedWait = nextIsOpen ? activeCount * nextMinPerCar : 0;
        const nextNote = patch.coordinatorNote !== void 0 ? patch.coordinatorNote : existingRaw.coordinator_note ? String(existingRaw.coordinator_note) : null;
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        db.prepare(`
      UPDATE stations
      SET is_open = ?, station_status = ?, fuel_status = ?, max_queue_capacity = ?,
          minutes_per_car = ?, estimated_wait_minutes = ?, coordinator_note = ?, updated_at = ?
      WHERE id = ?
    `).run(
          nextIsOpen ? 1 : 0,
          nextStationStatus,
          nextFuelStatus,
          nextMaxCap,
          nextMinPerCar,
          nextEstimatedWait,
          nextNote,
          nowIso,
          stationId
        );
        const updatedRaw = db.prepare("SELECT * FROM stations WHERE id = ? LIMIT 1").get(stationId);
        const updated = mapStationRow(updatedRaw);
        emitSyncEventRecord(db, {
          type: "STATION_STATUS_UPDATED",
          actor: "COORDINATOR",
          summary: `Coordinator set ${updated.name}: ${updated.isOpen ? "OPEN" : "CLOSED"} \xB7 ${updated.fuelStatus}`,
          stationId,
          payload: {
            isOpen: updated.isOpen,
            stationStatus: updated.stationStatus,
            fuelStatus: updated.fuelStatus,
            maxQueueCapacity: updated.maxQueueCapacity,
            minutesPerCar: updated.minutesPerCar,
            estimatedWaitMinutes: updated.estimatedWaitMinutes,
            updatedBy: coordinatorName
          }
        });
        realtimeBus.publish({ kind: "STATION_UPDATED", stationId });
        return updated;
      },
      async listQueueTickets(stationId) {
        const db = ensureSchemaAndSeed();
        const rows = stationId ? db.prepare("SELECT * FROM queue_tickets WHERE station_id = ? ORDER BY created_at ASC").all(stationId) : db.prepare("SELECT * FROM queue_tickets ORDER BY created_at ASC").all();
        return rows.map(mapTicketRow);
      },
      async transitionQueueTicket(ticketId, action, coordinatorName) {
        const db = ensureSchemaAndSeed();
        const ticketRaw = db.prepare("SELECT * FROM queue_tickets WHERE id = ? LIMIT 1").get(ticketId);
        if (!ticketRaw) {
          return { error: "Queue ticket not found", statusCode: 404 };
        }
        const ticket = mapTicketRow(ticketRaw);
        const stationRaw = db.prepare("SELECT * FROM stations WHERE id = ? LIMIT 1").get(ticket.stationId);
        const driverRaw = db.prepare("SELECT * FROM drivers WHERE id = ? LIMIT 1").get(ticket.driverId);
        const todayEAT = getTodayEAT();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        if (action === "COMPLETE") {
          const lockCheck = checkPlateOrDriverDailyLock(db, ticket.driverId, ticket.plateNumber, todayEAT);
          if (lockCheck.locked) {
            return {
              error: lockCheck.reason || `Daily quota blocked for ${ticket.plateNumber} today (${todayEAT}).`,
              statusCode: 409
            };
          }
          const receiptCode = `FOL-${todayEAT.replace(/-/g, "").slice(-4)}-${ticket.queueNumber ?? 1}`;
          const vehicleType = driverRaw?.vehicle_type || "SEDAN";
          const litersEstimate = VEHICLE_LITERS2[vehicleType] ?? 35;
          const stationName = stationRaw ? String(stationRaw.name) : ticket.stationName || ticket.stationId;
          const logId = `log-${crypto2.randomUUID()}`;
          db.exec("BEGIN IMMEDIATE");
          try {
            db.prepare(`
          UPDATE queue_tickets
          SET status = 'COMPLETED',
              checked_in_at = COALESCE(checked_in_at, ?),
              completed_at = ?,
              updated_at = ?
          WHERE id = ?
        `).run(nowIso, nowIso, nowIso, ticketId);
            db.prepare(`
          UPDATE drivers
          SET daily_refill_count = 1,
              last_refill_date = ?,
              is_daily_locked = 1,
              coordinator_override_active = 0,
              last_refill_station_name = ?,
              last_refill_receipt_code = ?,
              status = 'DAILY_LOCKED',
              updated_at = ?
          WHERE id = ? OR UPPER(TRIM(plate_number)) = UPPER(TRIM(?))
        `).run(todayEAT, stationName, receiptCode, nowIso, ticket.driverId, ticket.plateNumber);
            db.prepare(`
          INSERT INTO refill_logs (
            id, driver_id, user_id, plate_number, station_id, station_name, ticket_number,
            receipt_code, fuel_type, liters_estimate, refill_date_eat, verified_by_coordinator,
            override_reason, is_override, timestamp
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?)
        `).run(
              logId,
              ticket.driverId,
              ticket.userId ?? null,
              ticket.plateNumber,
              ticket.stationId,
              stationName,
              ticket.ticketNumber,
              receiptCode,
              ticket.fuelType ?? "BENZINE",
              litersEstimate,
              todayEAT,
              coordinatorName,
              nowIso
            );
            const updatedStation = recalculateStationStats(db, ticket.stationId);
            emitSyncEventRecord(db, {
              type: "REFILL_COMPLETED_QUOTA_LOCKED",
              actor: "COORDINATOR",
              summary: `Refill completed for ${ticket.plateNumber} at ${stationName} \xB7 Daily quota locked (0/1)`,
              stationId: ticket.stationId,
              ticketId: ticket.id,
              driverId: ticket.driverId,
              payload: {
                ticketNumber: ticket.ticketNumber,
                plateNumber: ticket.plateNumber,
                receiptCode,
                refillDateEAT: todayEAT,
                dailyQuotaRemaining: 0,
                verifiedByCoordinator: coordinatorName
              }
            });
            db.exec("COMMIT");
            const updatedTicketRaw = db.prepare("SELECT * FROM queue_tickets WHERE id = ? LIMIT 1").get(ticketId);
            const logRow = db.prepare(
              `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
             FROM refill_logs r LEFT JOIN drivers d ON r.driver_id = d.id WHERE r.id = ? LIMIT 1`
            ).get(logId);
            realtimeBus.publish({
              kind: "REFILL_LOGGED",
              stationId: ticket.stationId,
              ticketId: ticket.id,
              driverId: ticket.driverId,
              userId: ticket.userId
            });
            return {
              ticket: mapTicketRow(updatedTicketRaw),
              station: updatedStation,
              refillLog: mapRefillLogRow(logRow)
            };
          } catch (err) {
            db.exec("ROLLBACK");
            throw err;
          }
        }
        const nextStatusMap = {
          CALL: "CALLED",
          CHECK_IN: "CHECKED_IN",
          START_REFUEL: "REFUELING",
          NO_SHOW: "NO_SHOW"
        };
        const nextStatus = nextStatusMap[action];
        db.exec("BEGIN IMMEDIATE");
        try {
          const checkedInVal = action === "CHECK_IN" || action === "START_REFUEL" ? ticket.checkedInAt ?? nowIso : ticket.checkedInAt;
          const arrivalWindowVal = action === "CALL" ? "Proceed Now (Within 10 min)" : ticket.arrivalWindow;
          db.prepare(`
        UPDATE queue_tickets
        SET status = ?,
            checked_in_at = ?,
            arrival_window = ?,
            updated_at = ?
        WHERE id = ?
      `).run(nextStatus, checkedInVal, arrivalWindowVal, nowIso, ticketId);
          const updatedStation = recalculateStationStats(db, ticket.stationId);
          emitSyncEventRecord(db, {
            type: `TICKET_${nextStatus}`,
            actor: "COORDINATOR",
            summary: `Coordinator marked ${ticket.ticketNumber} (${ticket.plateNumber}) as ${nextStatus}`,
            stationId: ticket.stationId,
            ticketId: ticket.id,
            driverId: ticket.driverId,
            payload: {
              ticketNumber: ticket.ticketNumber,
              plateNumber: ticket.plateNumber,
              status: nextStatus,
              coordinatorName
            }
          });
          db.exec("COMMIT");
          const updatedTicketRaw = db.prepare("SELECT * FROM queue_tickets WHERE id = ? LIMIT 1").get(ticketId);
          realtimeBus.publish({
            kind: "TICKET_UPDATED",
            stationId: ticket.stationId,
            ticketId: ticket.id,
            driverId: ticket.driverId,
            userId: ticket.userId
          });
          return {
            ticket: mapTicketRow(updatedTicketRaw),
            station: updatedStation
          };
        } catch (err) {
          db.exec("ROLLBACK");
          throw err;
        }
      },
      async callNextWaitingDriver(stationId, coordinatorName) {
        const db = ensureSchemaAndSeed();
        const nextWaiting = db.prepare(
          `SELECT id FROM queue_tickets WHERE station_id = ? AND status = 'WAITING' ORDER BY created_at ASC LIMIT 1`
        ).get(stationId);
        if (!nextWaiting) {
          return { error: "No waiting drivers in this station queue.", statusCode: 404 };
        }
        return await this.transitionQueueTicket(nextWaiting.id, "CALL", coordinatorName);
      },
      async listRefillAuditLogs() {
        const db = ensureSchemaAndSeed();
        const rows = db.prepare(
          `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
         FROM refill_logs r
         LEFT JOIN drivers d ON r.driver_id = d.id
         ORDER BY r.timestamp DESC
         LIMIT 100`
        ).all();
        return rows.map(mapRefillLogRow);
      },
      async listDriversOverview() {
        const db = ensureSchemaAndSeed();
        const rows = db.prepare("SELECT * FROM drivers ORDER BY is_daily_locked DESC, full_name ASC").all();
        return rows.map((row) => mapDriverRow(normalizeDailyResetForRow(db, row)));
      },
      async lookupDriverByPlateOrPhone(query) {
        const db = ensureSchemaAndSeed();
        const cleaned = query.trim();
        if (!cleaned) return { drivers: [], logs: [] };
        const pattern = `%${cleaned}%`;
        const matchedRaw = db.prepare(
          `SELECT * FROM drivers
         WHERE plate_number LIKE ? COLLATE NOCASE
            OR phone_number LIKE ? COLLATE NOCASE
            OR full_name LIKE ? COLLATE NOCASE
         LIMIT 20`
        ).all(pattern, pattern, pattern);
        const matchedDrivers = matchedRaw.map((r) => mapDriverRow(normalizeDailyResetForRow(db, r)));
        if (matchedDrivers.length === 0) {
          return { drivers: [], logs: [] };
        }
        const placeholders = matchedDrivers.map(() => "?").join(",");
        const logRows = db.prepare(
          `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
         FROM refill_logs r
         LEFT JOIN drivers d ON r.driver_id = d.id
         WHERE r.driver_id IN (${placeholders})
         ORDER BY r.timestamp DESC
         LIMIT 30`
        ).all(...matchedDrivers.map((d) => d.id));
        return {
          drivers: matchedDrivers,
          logs: logRows.map(mapRefillLogRow)
        };
      },
      async overrideDriverDailyLock(driverId, reason, coordinatorName) {
        const db = ensureSchemaAndSeed();
        const driverRaw = db.prepare("SELECT * FROM drivers WHERE id = ? LIMIT 1").get(driverId);
        if (!driverRaw) {
          return { error: "Driver record not found.", statusCode: 404 };
        }
        const driver = mapDriverRow(driverRaw);
        const todayEAT = getTodayEAT();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const logId = `log-${crypto2.randomUUID()}`;
        db.exec("BEGIN IMMEDIATE");
        try {
          db.prepare(`
        UPDATE drivers
        SET daily_refill_count = 0,
            is_daily_locked = 0,
            coordinator_override_active = 1,
            status = 'ACTIVE',
            updated_at = ?
        WHERE id = ? OR UPPER(TRIM(plate_number)) = UPPER(TRIM(?))
      `).run(nowIso, driverId, driver.plateNumber);
          db.prepare(`
        INSERT INTO refill_logs (
          id, driver_id, user_id, plate_number, station_id, station_name, ticket_number,
          receipt_code, fuel_type, liters_estimate, refill_date_eat, verified_by_coordinator,
          override_reason, is_override, timestamp
        ) VALUES (?, ?, ?, ?, 'station-01', 'Hawassa City Coordinator Override', 'OVERRIDE', ?, 'BENZINE', 0, ?, ?, ?, 1, ?)
      `).run(
            logId,
            driver.id,
            driver.userId ?? null,
            driver.plateNumber,
            `OVR-${todayEAT.replace(/-/g, "").slice(-4)}`,
            todayEAT,
            coordinatorName,
            reason.trim(),
            nowIso
          );
          emitSyncEventRecord(db, {
            type: "DAILY_LOCK_OVERRIDDEN",
            actor: "COORDINATOR",
            summary: `Coordinator granted daily refill quota override for ${driver.plateNumber} (1/1 Eligible)`,
            stationId: "CITY_WIDE",
            driverId: driver.id,
            payload: {
              plateNumber: driver.plateNumber,
              reason: reason.trim(),
              overriddenBy: coordinatorName,
              refillDateEAT: todayEAT
            }
          });
          db.exec("COMMIT");
          const updatedRaw = db.prepare("SELECT * FROM drivers WHERE id = ? LIMIT 1").get(driverId);
          const overrideRaw = db.prepare("SELECT * FROM refill_logs WHERE id = ? LIMIT 1").get(logId);
          realtimeBus.publish({
            kind: "DRIVER_UPDATED",
            driverId: driver.id,
            userId: driver.userId
          });
          return {
            driver: mapDriverRow(updatedRaw),
            overrideLog: mapRefillLogRow(overrideRaw)
          };
        } catch (err) {
          db.exec("ROLLBACK");
          throw err;
        }
      },
      async listSyncEvents() {
        const db = ensureSchemaAndSeed();
        const rows = db.prepare("SELECT * FROM sync_events ORDER BY timestamp DESC LIMIT 40").all();
        return rows.map(mapSyncEventRow);
      },
      async listIssueReports() {
        const db = ensureSchemaAndSeed();
        const rows = db.prepare("SELECT * FROM issue_reports ORDER BY created_at DESC LIMIT 50").all();
        return rows.map(mapIssueReportRow);
      },
      // --- Driver App Operations (Shared Real-Time Database) ---
      async getOrCreateDriverByAuth(userId, defaultName, defaultPhone) {
        const db = ensureSchemaAndSeed();
        const existing = db.prepare("SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1").get(userId, userId);
        if (existing) {
          return mapDriverRow(normalizeDailyResetForRow(db, existing));
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const safeName = defaultName.trim().slice(0, 60) || "Hawassa Driver";
        const safePhone = defaultPhone?.trim() || "+251900000000";
        const id = `drv-${userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28) || crypto2.randomUUID().slice(0, 8)}`;
        db.prepare(`
      INSERT INTO drivers (
        id, user_id, full_name, phone_number, plate_number, vehicle_type,
        daily_refill_count, last_refill_date, is_daily_locked, coordinator_override_active,
        onboarding_completed, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'ET-3-PENDING', 'SEDAN', 0, NULL, 0, 0, 0, 'ACTIVE', ?, ?)
    `).run(id, userId, safeName, safePhone, nowIso, nowIso);
        const created = db.prepare("SELECT * FROM drivers WHERE id = ? LIMIT 1").get(id);
        realtimeBus.publish({ kind: "DRIVER_UPDATED", driverId: id, userId });
        return mapDriverRow(created);
      },
      async saveDriverProfile(userId, input) {
        const db = ensureSchemaAndSeed();
        const cleanName = input.fullName.trim();
        const cleanPhone = input.phoneNumber.trim();
        const cleanPlate = input.plateNumber.trim().toUpperCase();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const current = await this.getOrCreateDriverByAuth(userId, cleanName, cleanPhone);
        const todayEAT = getTodayEAT();
        const samePlateRow = db.prepare(
          `SELECT * FROM drivers WHERE UPPER(TRIM(plate_number)) = ? AND id != ? LIMIT 1`
        ).get(cleanPlate, current.id);
        let inheritLock = false;
        let lastStation = current.lastRefillStationName ?? null;
        let lastReceipt = current.lastRefillReceiptCode ?? null;
        if (samePlateRow) {
          const normalized = normalizeDailyResetForRow(db, samePlateRow);
          if (Boolean(normalized.is_daily_locked) && String(normalized.last_refill_date || "") === todayEAT) {
            inheritLock = true;
            lastStation = normalized.last_refill_station_name ? String(normalized.last_refill_station_name) : lastStation;
            lastReceipt = normalized.last_refill_receipt_code ? String(normalized.last_refill_receipt_code) : lastReceipt;
          }
        }
        db.prepare(`
      UPDATE drivers
      SET full_name = ?,
          phone_number = ?,
          plate_number = ?,
          vehicle_type = ?,
          onboarding_completed = 1,
          daily_refill_count = CASE WHEN ? = 1 THEN 1 ELSE daily_refill_count END,
          last_refill_date = CASE WHEN ? = 1 THEN ? ELSE last_refill_date END,
          is_daily_locked = CASE WHEN ? = 1 THEN 1 ELSE is_daily_locked END,
          last_refill_station_name = ?,
          last_refill_receipt_code = ?,
          status = CASE WHEN ? = 1 THEN 'DAILY_LOCKED' ELSE status END,
          updated_at = ?
      WHERE id = ?
    `).run(
          cleanName,
          cleanPhone,
          cleanPlate,
          input.vehicleType,
          inheritLock ? 1 : 0,
          inheritLock ? 1 : 0,
          todayEAT,
          inheritLock ? 1 : 0,
          lastStation,
          lastReceipt,
          inheritLock ? 1 : 0,
          nowIso,
          current.id
        );
        const updated = db.prepare("SELECT * FROM drivers WHERE id = ? LIMIT 1").get(current.id);
        realtimeBus.publish({ kind: "DRIVER_UPDATED", driverId: current.id, userId });
        return mapDriverRow(updated);
      },
      async getDriverBootstrap(userId, defaultName) {
        const db = ensureSchemaAndSeed();
        const driver = await this.getOrCreateDriverByAuth(userId, defaultName);
        const stations = await this.listStations();
        const ticketRows = db.prepare(
          `SELECT * FROM queue_tickets WHERE driver_id = ? OR user_id = ? ORDER BY created_at DESC`
        ).all(driver.id, userId);
        const logRows = db.prepare(
          `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
         FROM refill_logs r
         LEFT JOIN drivers d ON r.driver_id = d.id
         WHERE r.driver_id = ? OR r.user_id = ? OR UPPER(TRIM(r.plate_number)) = UPPER(TRIM(?))
         ORDER BY r.timestamp DESC LIMIT 30`
        ).all(driver.id, userId, driver.plateNumber);
        const eventRows = db.prepare(
          `SELECT * FROM sync_events
         WHERE driver_id = ? OR driver_id IS NULL OR actor = 'COORDINATOR'
         ORDER BY timestamp DESC LIMIT 25`
        ).all(driver.id);
        return {
          driver,
          stations,
          tickets: ticketRows.map(mapTicketRow),
          refillLogs: logRows.map(mapRefillLogRow),
          syncEvents: eventRows.map(mapSyncEventRow)
        };
      },
      async joinDriverQueue(userId, stationId, fuelType) {
        const db = ensureSchemaAndSeed();
        const todayEAT = getTodayEAT();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const driverRaw = db.prepare("SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1").get(userId, userId);
        if (!driverRaw) {
          return { error: "Driver profile not found. Complete registration first.", statusCode: 404 };
        }
        const driver = mapDriverRow(normalizeDailyResetForRow(db, driverRaw));
        if (!driver.onboardingCompleted || driver.plateNumber === "ET-3-PENDING") {
          return { error: "Complete vehicle plate registration before joining a queue.", statusCode: 400 };
        }
        const lockCheck = checkPlateOrDriverDailyLock(db, driver.id, driver.plateNumber, todayEAT);
        if (lockCheck.locked) {
          return {
            error: "Daily refill limit reached (0/1 remaining today). Resets at midnight EAT.",
            statusCode: 409
          };
        }
        const existingActive = db.prepare(
          `SELECT * FROM queue_tickets
         WHERE (driver_id = ? OR UPPER(TRIM(plate_number)) = UPPER(TRIM(?)))
           AND status IN ('WAITING','CALLED','CHECKED_IN','REFUELING')
         LIMIT 1`
        ).get(driver.id, driver.plateNumber);
        if (existingActive) {
          return {
            error: `You already have an active queue pass (${String(existingActive.ticket_number)}) at ${String(existingActive.station_name)}.`,
            statusCode: 409
          };
        }
        const stationRaw = db.prepare("SELECT * FROM stations WHERE id = ? LIMIT 1").get(stationId);
        if (!stationRaw) {
          return { error: "Selected Hawassa station not found.", statusCode: 404 };
        }
        const station = mapStationRow(stationRaw);
        if (!station.isOpen || station.stationStatus !== "OPEN" || station.fuelStatus === "OUT_OF_STOCK") {
          return {
            error: `${station.name} is currently unavailable (${station.isOpen ? station.fuelStatus : "CLOSED"}).`,
            statusCode: 409
          };
        }
        if (station.activeQueueCount >= station.maxQueueCapacity) {
          return {
            error: `${station.name} virtual queue is at capacity (${station.maxQueueCapacity}).`,
            statusCode: 409
          };
        }
        const ticketNum = Math.min(9999, Math.max(1, station.nextTicketNumber ?? station.activeQueueCount + 1));
        const ticketNumber = `#Q-${String(ticketNum).padStart(3, "0")}`;
        const waitMins = Math.max(4, (station.activeQueueCount + 1) * station.minutesPerCar);
        const arrivalWindow = computeArrivalWindowEAT(waitMins);
        const ticketId = `tkt-${crypto2.randomUUID().replace(/-/g, "").slice(0, 12)}`;
        db.exec("BEGIN IMMEDIATE");
        try {
          db.prepare(`
        INSERT INTO queue_tickets (
          id, ticket_number, queue_number, driver_id, user_id, driver_name, plate_number,
          phone_number, station_id, station_name, station_area, fuel_type,
          estimated_wait_minutes, current_serving_number, quota_date_eat, status,
          arrival_window, created_at, checked_in_at, completed_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'WAITING', ?, ?, NULL, NULL, ?)
      `).run(
            ticketId,
            ticketNumber,
            ticketNum,
            driver.id,
            userId,
            driver.fullName,
            driver.plateNumber,
            driver.phoneNumber,
            station.id,
            station.name,
            station.area,
            fuelType,
            waitMins,
            station.currentServingSeq ?? 1,
            todayEAT,
            arrivalWindow,
            nowIso,
            nowIso
          );
          db.prepare(`UPDATE stations SET next_ticket_number = ?, updated_at = ? WHERE id = ?`).run(
            Math.min(9999, ticketNum + 1),
            nowIso,
            station.id
          );
          const updatedStation = recalculateStationStats(db, station.id) ?? station;
          emitSyncEventRecord(db, {
            type: "DRIVER_JOINED_QUEUE",
            actor: "DRIVER",
            summary: `Driver ${driver.plateNumber} joined ${station.name} (${ticketNumber})`,
            stationId: station.id,
            ticketId,
            driverId: driver.id,
            payload: {
              ticketNumber,
              plateNumber: driver.plateNumber,
              driverName: driver.fullName,
              fuelType,
              arrivalWindow
            }
          });
          db.exec("COMMIT");
          const createdTicketRaw = db.prepare("SELECT * FROM queue_tickets WHERE id = ? LIMIT 1").get(ticketId);
          realtimeBus.publish({
            kind: "TICKET_UPDATED",
            stationId: station.id,
            ticketId,
            driverId: driver.id,
            userId
          });
          return {
            ticket: mapTicketRow(createdTicketRaw),
            station: updatedStation
          };
        } catch (err) {
          db.exec("ROLLBACK");
          throw err;
        }
      },
      async advanceDriverTicket(userId, ticketId, newStatus) {
        const db = ensureSchemaAndSeed();
        const ticketRaw = db.prepare("SELECT * FROM queue_tickets WHERE id = ? LIMIT 1").get(ticketId);
        if (!ticketRaw) {
          return { error: "Queue ticket not found.", statusCode: 404 };
        }
        const ticket = mapTicketRow(ticketRaw);
        const driverRaw = db.prepare("SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1").get(userId, userId);
        if (!driverRaw || String(driverRaw.id) !== ticket.driverId && ticket.userId !== userId) {
          return { error: "You do not own this queue ticket.", statusCode: 403 };
        }
        if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(ticket.status)) {
          return { error: `Ticket ${ticket.ticketNumber} is already ${ticket.status}.`, statusCode: 409 };
        }
        if (newStatus === "COMPLETED") {
          return await this.transitionQueueTicket(
            ticketId,
            "COMPLETE",
            `Driver Self-Check (${ticket.plateNumber})`
          );
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        db.exec("BEGIN IMMEDIATE");
        try {
          const checkedInVal = newStatus === "CHECKED_IN" || newStatus === "REFUELING" ? ticket.checkedInAt ?? nowIso : ticket.checkedInAt;
          db.prepare(`
        UPDATE queue_tickets
        SET status = ?, checked_in_at = ?, updated_at = ?
        WHERE id = ?
      `).run(newStatus, checkedInVal, nowIso, ticketId);
          const updatedStation = recalculateStationStats(db, ticket.stationId);
          emitSyncEventRecord(db, {
            type: newStatus === "CANCELLED" ? "QUEUE_CANCELLED" : `DRIVER_MARKED_${newStatus}`,
            actor: "DRIVER",
            summary: newStatus === "CANCELLED" ? `Driver ${ticket.plateNumber} cancelled ${ticket.ticketNumber} at ${ticket.stationName}` : `Driver ${ticket.ticketNumber} (${ticket.plateNumber}) marked ${newStatus}`,
            stationId: ticket.stationId,
            ticketId: ticket.id,
            driverId: ticket.driverId,
            payload: {
              ticketNumber: ticket.ticketNumber,
              plateNumber: ticket.plateNumber,
              status: newStatus
            }
          });
          db.exec("COMMIT");
          const updatedRaw = db.prepare("SELECT * FROM queue_tickets WHERE id = ? LIMIT 1").get(ticketId);
          realtimeBus.publish({
            kind: "TICKET_UPDATED",
            stationId: ticket.stationId,
            ticketId: ticket.id,
            driverId: ticket.driverId,
            userId
          });
          return {
            ticket: mapTicketRow(updatedRaw),
            station: updatedStation
          };
        } catch (err) {
          db.exec("ROLLBACK");
          throw err;
        }
      },
      async reportStationIssue(userId, stationId, category, notes) {
        const db = ensureSchemaAndSeed();
        const cleanNotes = notes.trim();
        if (cleanNotes.length < 3 || cleanNotes.length > 300) {
          return { error: "Report notes must be 3\u2013300 characters.", statusCode: 400 };
        }
        const driverRaw = db.prepare("SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1").get(userId, userId);
        const stationRaw = db.prepare("SELECT * FROM stations WHERE id = ? LIMIT 1").get(stationId);
        if (!stationRaw) {
          return { error: "Station not found.", statusCode: 404 };
        }
        const reportId = `rep-${crypto2.randomUUID().replace(/-/g, "").slice(0, 12)}`;
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const driverId = driverRaw ? String(driverRaw.id) : userId;
        const plateNumber = driverRaw ? String(driverRaw.plate_number) : "UNKNOWN";
        const stationName = String(stationRaw.name);
        db.prepare(`
      INSERT INTO issue_reports (id, driver_id, user_id, plate_number, station_id, station_name, category, notes, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?)
    `).run(reportId, driverId, userId, plateNumber, stationId, stationName, category, cleanNotes, nowIso);
        emitSyncEventRecord(db, {
          type: "ISSUE_REPORTED",
          actor: "DRIVER",
          summary: `Driver ${plateNumber} reported ${category} at ${stationName}: ${cleanNotes}`,
          stationId,
          driverId,
          payload: {
            category,
            notes: cleanNotes,
            plateNumber
          }
        });
        realtimeBus.publish({
          kind: "ISSUE_REPORTED",
          stationId,
          driverId,
          userId
        });
        const created = db.prepare("SELECT * FROM issue_reports WHERE id = ? LIMIT 1").get(reportId);
        return { report: mapIssueReportRow(created) };
      }
    };
  }
});

// src/app.ts
init_realtimeBus();
import crypto4 from "node:crypto";
import express from "express";

// src/db/supabaseStore.ts
init_realtimeBus();
init_seedData();
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
var VEHICLE_LITERS = {
  SEDAN: 35,
  BAJAJ: 10,
  MINIBUS: 55,
  SUV_PICKUP: 65,
  TRUCK: 120,
  MOTORCYCLE: 8
};
var client = null;
var seeded = false;
var realtimeSubscribed = false;
function isSupabaseConfigured() {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}
function getClient() {
  if (!client) {
    const url = process.env.SUPABASE_URL?.trim() || "";
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
    if (!url || !key) {
      throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set on the server.");
    }
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }
  if (!realtimeSubscribed) {
    realtimeSubscribed = true;
    client.channel("fawlesho-shared-realtime").on("postgres_changes", { event: "*", schema: "public", table: "stations" }, (payload) => {
      const rec = payload.new || payload.old;
      realtimeBus.publish({ kind: "STATION_UPDATED", stationId: rec?.id ? String(rec.id) : void 0 });
    }).on("postgres_changes", { event: "*", schema: "public", table: "queue_tickets" }, (payload) => {
      const rec = payload.new || payload.old;
      realtimeBus.publish({
        kind: "TICKET_UPDATED",
        stationId: rec?.station_id ? String(rec.station_id) : void 0,
        ticketId: rec?.id ? String(rec.id) : void 0,
        driverId: rec?.driver_id ? String(rec.driver_id) : void 0
      });
    }).on("postgres_changes", { event: "*", schema: "public", table: "drivers" }, (payload) => {
      const rec = payload.new || payload.old;
      realtimeBus.publish({
        kind: "DRIVER_UPDATED",
        driverId: rec?.id ? String(rec.id) : void 0,
        userId: rec?.user_id ? String(rec.user_id) : void 0
      });
    }).on("postgres_changes", { event: "*", schema: "public", table: "refill_logs" }, () => {
      realtimeBus.publish({ kind: "REFILL_LOGGED" });
    }).on("postgres_changes", { event: "*", schema: "public", table: "issue_reports" }, () => {
      realtimeBus.publish({ kind: "ISSUE_REPORTED" });
    }).subscribe();
  }
  return client;
}
function mapStation(r) {
  return {
    id: String(r.id),
    name: String(r.name),
    brand: String(r.brand),
    brandCode: String(r.brand_code),
    area: String(r.area),
    landmark: String(r.landmark ?? ""),
    plusCode: String(r.plus_code ?? ""),
    latitude: Number(r.latitude ?? 7.0504),
    longitude: Number(r.longitude ?? 38.4815),
    twentyFourHours: Boolean(r.twenty_four_hours),
    isOpen: Boolean(r.is_open),
    stationStatus: r.station_status || (r.is_open ? "OPEN" : "CLOSED"),
    fuelStatus: r.fuel_status,
    activeQueueCount: Number(r.active_queue_count ?? 0),
    currentServingNumber: r.current_serving_number ? String(r.current_serving_number) : null,
    currentServingSeq: Number(r.current_serving_seq ?? 1),
    nextTicketNumber: Number(r.next_ticket_number ?? 1),
    estimatedWaitMinutes: Number(r.estimated_wait_minutes ?? 0),
    maxQueueCapacity: Number(r.max_queue_capacity ?? 40),
    minutesPerCar: Number(r.minutes_per_car ?? 4),
    coordinatorNote: r.coordinator_note ? String(r.coordinator_note) : null,
    updatedAt: String(r.updated_at)
  };
}
function mapDriver(r) {
  return {
    id: String(r.id),
    userId: r.user_id ? String(r.user_id) : void 0,
    fullName: String(r.full_name),
    phoneNumber: String(r.phone_number),
    plateNumber: String(r.plate_number),
    vehicleType: r.vehicle_type || "SEDAN",
    dailyRefillCount: Number(r.daily_refill_count ?? 0),
    lastRefillDate: r.last_refill_date ? String(r.last_refill_date) : null,
    isDailyLocked: Boolean(r.is_daily_locked),
    coordinatorOverrideActive: Boolean(r.coordinator_override_active),
    lastRefillStationName: r.last_refill_station_name ? String(r.last_refill_station_name) : null,
    lastRefillReceiptCode: r.last_refill_receipt_code ? String(r.last_refill_receipt_code) : null,
    onboardingCompleted: Boolean(r.onboarding_completed),
    status: r.status,
    createdAt: r.created_at ? String(r.created_at) : void 0,
    updatedAt: r.updated_at ? String(r.updated_at) : void 0
  };
}
function mapTicket(r) {
  return {
    id: String(r.id),
    ticketNumber: String(r.ticket_number),
    queueNumber: Number(r.queue_number ?? 1),
    driverId: String(r.driver_id),
    userId: r.user_id ? String(r.user_id) : void 0,
    driverName: String(r.driver_name),
    plateNumber: String(r.plate_number),
    phoneNumber: String(r.phone_number),
    stationId: String(r.station_id),
    stationName: String(r.station_name ?? ""),
    stationArea: String(r.station_area ?? ""),
    fuelType: r.fuel_type || "BENZINE",
    estimatedWaitMinutes: Number(r.estimated_wait_minutes ?? 0),
    currentServingNumber: Number(r.current_serving_number ?? 1),
    quotaDateEat: String(r.quota_date_eat ?? getTodayEAT()),
    status: r.status,
    arrivalWindow: String(r.arrival_window),
    createdAt: String(r.created_at),
    checkedInAt: r.checked_in_at ? String(r.checked_in_at) : null,
    completedAt: r.completed_at ? String(r.completed_at) : null,
    updatedAt: r.updated_at ? String(r.updated_at) : void 0
  };
}
function mapRefillLog(r) {
  const joinedDriver = r.drivers;
  return {
    id: String(r.id),
    driverId: String(r.driver_id),
    userId: r.user_id ? String(r.user_id) : void 0,
    plateNumber: String(r.plate_number),
    driverName: joinedDriver?.full_name ? String(joinedDriver.full_name) : void 0,
    phoneNumber: joinedDriver?.phone_number ? String(joinedDriver.phone_number) : void 0,
    stationId: String(r.station_id),
    stationName: String(r.station_name),
    ticketNumber: String(r.ticket_number),
    receiptCode: r.receipt_code ? String(r.receipt_code) : void 0,
    fuelType: r.fuel_type || "BENZINE",
    litersEstimate: Number(r.liters_estimate ?? 35),
    refillDateEAT: String(r.refill_date_eat),
    verifiedByCoordinator: String(r.verified_by_coordinator),
    overrideReason: r.override_reason ? String(r.override_reason) : null,
    isOverride: Boolean(r.is_override),
    timestamp: String(r.timestamp)
  };
}
function mapSyncEvent(r) {
  return {
    id: String(r.id),
    type: String(r.type),
    actor: r.actor || "COORDINATOR",
    summary: String(r.summary ?? ""),
    stationId: String(r.station_id),
    ticketId: r.ticket_id ? String(r.ticket_id) : null,
    driverId: r.driver_id ? String(r.driver_id) : null,
    payload: r.payload ?? {},
    timestamp: String(r.timestamp)
  };
}
function mapIssueReport(r) {
  return {
    id: String(r.id),
    driverId: String(r.driver_id),
    userId: r.user_id ? String(r.user_id) : void 0,
    plateNumber: String(r.plate_number),
    stationId: String(r.station_id),
    stationName: String(r.station_name),
    category: r.category,
    notes: String(r.notes),
    status: r.status || "SUBMITTED",
    createdAt: String(r.created_at)
  };
}
async function recalculateStation(sb, stationId) {
  const { data: stationRow } = await sb.from("stations").select("*").eq("id", stationId).maybeSingle();
  if (!stationRow) return null;
  const { data: activeRows } = await sb.from("queue_tickets").select("*").eq("station_id", stationId).in("status", ["WAITING", "CALLED", "CHECKED_IN", "REFUELING"]).order("created_at", { ascending: true });
  const list = activeRows ?? [];
  const serving = list.find((t) => t.status === "REFUELING") ?? list.find((t) => t.status === "CHECKED_IN") ?? list.find((t) => t.status === "CALLED") ?? null;
  const isOpen = Boolean(stationRow.is_open);
  const minutesPerCar = Number(stationRow.minutes_per_car ?? 4);
  const estimatedWaitMinutes = isOpen ? list.length * minutesPerCar : 0;
  const { data: updated } = await sb.from("stations").update({
    active_queue_count: list.length,
    current_serving_number: serving ? serving.ticket_number : stationRow.current_serving_number,
    current_serving_seq: serving ? serving.queue_number : stationRow.current_serving_seq,
    estimated_wait_minutes: estimatedWaitMinutes,
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  }).eq("id", stationId).select("*").single();
  return updated ? mapStation(updated) : null;
}
async function emitSyncEvent(sb, params) {
  await sb.from("sync_events").insert({
    id: `evt-${crypto.randomUUID()}`,
    type: params.type,
    actor: params.actor,
    summary: params.summary,
    station_id: params.stationId,
    ticket_id: params.ticketId ?? null,
    driver_id: params.driverId ?? null,
    payload: params.payload,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
}
var supabaseStore = {
  async ensureSeeded() {
    if (seeded) return;
    const sb = getClient();
    const { data: existing } = await sb.from("stations").select("id").limit(1);
    if (!existing || existing.length === 0) {
      const todayEAT = getTodayEAT();
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      await sb.from("stations").upsert(
        HAWASSA_STATIONS_SEED.map((s) => ({
          id: s.id,
          name: s.name,
          brand: s.brand,
          brand_code: s.brandCode,
          area: s.area,
          landmark: s.landmark,
          plus_code: s.plusCode,
          latitude: s.latitude,
          longitude: s.longitude,
          twenty_four_hours: s.twentyFourHours,
          is_open: s.isOpen,
          station_status: s.stationStatus,
          fuel_status: s.fuelStatus,
          active_queue_count: s.activeQueueCount,
          current_serving_number: s.currentServingNumber,
          current_serving_seq: s.currentServingSeq,
          next_ticket_number: s.nextTicketNumber,
          estimated_wait_minutes: s.estimatedWaitMinutes,
          max_queue_capacity: s.maxQueueCapacity,
          minutes_per_car: s.minutesPerCar,
          coordinator_note: s.coordinatorNote,
          updated_at: nowIso
        })),
        { onConflict: "id" }
      );
      await sb.from("drivers").upsert(
        buildSeedDrivers(todayEAT).map((d) => ({
          id: d.id,
          user_id: d.userId,
          full_name: d.fullName,
          phone_number: d.phoneNumber,
          plate_number: d.plateNumber,
          vehicle_type: d.vehicleType,
          daily_refill_count: d.dailyRefillCount,
          last_refill_date: d.lastRefillDate,
          is_daily_locked: d.isDailyLocked,
          coordinator_override_active: d.coordinatorOverrideActive,
          last_refill_station_name: d.lastRefillStationName,
          last_refill_receipt_code: d.lastRefillReceiptCode,
          onboarding_completed: d.onboardingCompleted,
          status: d.status,
          created_at: nowIso,
          updated_at: nowIso
        })),
        { onConflict: "id" }
      );
      await sb.from("queue_tickets").upsert(
        buildSeedTickets(todayEAT).map((t) => ({
          id: t.id,
          ticket_number: t.ticketNumber,
          queue_number: t.queueNumber,
          driver_id: t.driverId,
          user_id: t.userId,
          driver_name: t.driverName,
          plate_number: t.plateNumber,
          phone_number: t.phoneNumber,
          station_id: t.stationId,
          station_name: t.stationName,
          station_area: t.stationArea,
          fuel_type: t.fuelType,
          estimated_wait_minutes: t.estimatedWaitMinutes,
          current_serving_number: t.currentServingNumber,
          quota_date_eat: t.quotaDateEat,
          status: t.status,
          arrival_window: t.arrivalWindow,
          created_at: t.createdAt.toISOString(),
          checked_in_at: t.checkedInAt ? t.checkedInAt.toISOString() : null,
          completed_at: null,
          updated_at: nowIso
        })),
        { onConflict: "id" }
      );
      await sb.from("refill_logs").upsert(
        buildSeedRefillLogs(todayEAT).map((l) => ({
          id: l.id,
          driver_id: l.driverId,
          user_id: l.userId,
          plate_number: l.plateNumber,
          station_id: l.stationId,
          station_name: l.stationName,
          ticket_number: l.ticketNumber,
          receipt_code: l.receiptCode,
          fuel_type: l.fuelType,
          liters_estimate: l.litersEstimate,
          refill_date_eat: l.refillDateEAT,
          verified_by_coordinator: l.verifiedByCoordinator,
          override_reason: l.overrideReason,
          is_override: l.isOverride,
          timestamp: l.timestamp.toISOString()
        })),
        { onConflict: "id" }
      );
    }
    seeded = true;
  },
  async getOrCreateCoordinatorUser(uid, email, displayName) {
    const sb = getClient();
    const { data: existing } = await sb.from("coordinator_users").select("*").eq("uid", uid).maybeSingle();
    if (existing) {
      return {
        uid: String(existing.uid),
        email: String(existing.email),
        fullName: String(existing.full_name),
        badgeOrPhone: String(existing.badge_or_phone),
        role: existing.role,
        assignedStationId: existing.assigned_station_id ? String(existing.assigned_station_id) : null
      };
    }
    const fullName = displayName?.trim() || email.split("@")[0] || "Coordinator";
    const { data: inserted, error } = await sb.from("coordinator_users").upsert(
      {
        uid,
        email,
        full_name: fullName,
        badge_or_phone: "",
        role: "CITY_SUPERVISOR",
        assigned_station_id: null
      },
      { onConflict: "uid" }
    ).select("*").single();
    if (error) throw new Error(error.message);
    return {
      uid: String(inserted.uid),
      email: String(inserted.email),
      fullName: String(inserted.full_name),
      badgeOrPhone: String(inserted.badge_or_phone),
      role: inserted.role,
      assignedStationId: inserted.assigned_station_id ? String(inserted.assigned_station_id) : null
    };
  },
  async updateCoordinatorProfile(uid, input) {
    const sb = getClient();
    const { data: updated, error } = await sb.from("coordinator_users").update({
      full_name: input.fullName,
      badge_or_phone: input.badgeOrPhone,
      role: input.role,
      assigned_station_id: input.role === "CITY_SUPERVISOR" ? null : input.assignedStationId,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    }).eq("uid", uid).select("*").single();
    if (error) throw new Error(error.message);
    return {
      uid: String(updated.uid),
      email: String(updated.email),
      fullName: String(updated.full_name),
      badgeOrPhone: String(updated.badge_or_phone),
      role: updated.role,
      assignedStationId: updated.assigned_station_id ? String(updated.assigned_station_id) : null
    };
  },
  async listStations() {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from("stations").select("*").order("id", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapStation);
  },
  async updateStationControls(stationId, patch, coordinatorName) {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: existing } = await sb.from("stations").select("*").eq("id", stationId).maybeSingle();
    if (!existing) return null;
    const nextIsOpen = patch.isOpen !== void 0 ? patch.isOpen : patch.stationStatus !== void 0 ? patch.stationStatus === "OPEN" : Boolean(existing.is_open);
    const nextStationStatus = patch.stationStatus ?? (nextIsOpen ? "OPEN" : "CLOSED");
    const nextFuelStatus = patch.fuelStatus ?? existing.fuel_status;
    const nextMaxCap = patch.maxQueueCapacity ?? Number(existing.max_queue_capacity);
    const nextMinPerCar = patch.minutesPerCar ?? Number(existing.minutes_per_car);
    const nextEstimatedWait = nextIsOpen ? Number(existing.active_queue_count) * nextMinPerCar : 0;
    const { data: updated, error } = await sb.from("stations").update({
      is_open: nextIsOpen,
      station_status: nextStationStatus,
      fuel_status: nextFuelStatus,
      max_queue_capacity: nextMaxCap,
      minutes_per_car: nextMinPerCar,
      estimated_wait_minutes: nextEstimatedWait,
      coordinator_note: patch.coordinatorNote !== void 0 ? patch.coordinatorNote : existing.coordinator_note,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    }).eq("id", stationId).select("*").single();
    if (error) throw new Error(error.message);
    const station = mapStation(updated);
    await emitSyncEvent(sb, {
      type: "STATION_STATUS_UPDATED",
      actor: "COORDINATOR",
      summary: `Coordinator set ${station.name}: ${station.isOpen ? "OPEN" : "CLOSED"} \xB7 ${station.fuelStatus}`,
      stationId,
      payload: {
        isOpen: station.isOpen,
        fuelStatus: station.fuelStatus,
        maxQueueCapacity: station.maxQueueCapacity,
        minutesPerCar: station.minutesPerCar,
        estimatedWaitMinutes: station.estimatedWaitMinutes,
        updatedBy: coordinatorName
      }
    });
    realtimeBus.publish({ kind: "STATION_UPDATED", stationId });
    return station;
  },
  async listQueueTickets(stationId) {
    await this.ensureSeeded();
    const sb = getClient();
    let q = sb.from("queue_tickets").select("*").order("created_at", { ascending: true });
    if (stationId) q = q.eq("station_id", stationId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapTicket);
  },
  async transitionQueueTicket(ticketId, action, coordinatorName) {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: ticketRow } = await sb.from("queue_tickets").select("*").eq("id", ticketId).maybeSingle();
    if (!ticketRow) return { error: "Queue ticket not found", statusCode: 404 };
    const ticket = mapTicket(ticketRow);
    const { data: stationRow } = await sb.from("stations").select("*").eq("id", ticket.stationId).maybeSingle();
    const { data: driverRow } = await sb.from("drivers").select("*").eq("id", ticket.driverId).maybeSingle();
    const todayEAT = getTodayEAT();
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (action === "COMPLETE") {
      const normalizedPlate = ticket.plateNumber.trim().toUpperCase();
      const { data: plateDrivers } = await sb.from("drivers").select("*").ilike("plate_number", normalizedPlate);
      const alreadyLockedToday = (plateDrivers ?? []).some(
        (d) => Boolean(d.is_daily_locked) && String(d.last_refill_date || "") === todayEAT
      );
      if (alreadyLockedToday || driverRow && driverRow.is_daily_locked && driverRow.last_refill_date === todayEAT) {
        return {
          error: `Daily quota blocked: ${normalizedPlate} already refueled today (${todayEAT}). Use Emergency Override if authorized.`,
          statusCode: 409
        };
      }
      const receiptCode = `FOL-${todayEAT.replace(/-/g, "").slice(-4)}-${ticket.queueNumber ?? 1}`;
      const vehicleType = driverRow?.vehicle_type || "SEDAN";
      const litersEstimate = VEHICLE_LITERS[vehicleType] ?? 35;
      const stationName = stationRow?.name ? String(stationRow.name) : ticket.stationName || ticket.stationId;
      const { data: updatedTicket2 } = await sb.from("queue_tickets").update({
        status: "COMPLETED",
        checked_in_at: ticket.checkedInAt ?? nowIso,
        completed_at: nowIso,
        updated_at: nowIso
      }).eq("id", ticketId).select("*").single();
      await sb.from("drivers").update({
        daily_refill_count: 1,
        last_refill_date: todayEAT,
        is_daily_locked: true,
        coordinator_override_active: false,
        last_refill_station_name: stationName,
        last_refill_receipt_code: receiptCode,
        status: "DAILY_LOCKED",
        updated_at: nowIso
      }).eq("id", ticket.driverId);
      const logId = `log-${crypto.randomUUID()}`;
      const { data: insertedLog } = await sb.from("refill_logs").insert({
        id: logId,
        driver_id: ticket.driverId,
        user_id: ticket.userId ?? null,
        plate_number: ticket.plateNumber,
        station_id: ticket.stationId,
        station_name: stationName,
        ticket_number: ticket.ticketNumber,
        receipt_code: receiptCode,
        fuel_type: ticket.fuelType ?? "BENZINE",
        liters_estimate: litersEstimate,
        refill_date_eat: todayEAT,
        verified_by_coordinator: coordinatorName,
        override_reason: null,
        is_override: false,
        timestamp: nowIso
      }).select("*, drivers(full_name, phone_number)").single();
      const updatedStation2 = await recalculateStation(sb, ticket.stationId);
      await emitSyncEvent(sb, {
        type: "REFILL_COMPLETED_QUOTA_LOCKED",
        actor: "COORDINATOR",
        summary: `Refill completed for ${ticket.plateNumber} at ${stationName} \xB7 Daily quota locked (0/1)`,
        stationId: ticket.stationId,
        ticketId: ticket.id,
        driverId: ticket.driverId,
        payload: {
          ticketNumber: ticket.ticketNumber,
          plateNumber: ticket.plateNumber,
          receiptCode,
          refillDateEAT: todayEAT,
          dailyQuotaRemaining: 0,
          verifiedByCoordinator: coordinatorName
        }
      });
      realtimeBus.publish({ kind: "REFILL_LOGGED", stationId: ticket.stationId, ticketId: ticket.id, driverId: ticket.driverId });
      return {
        ticket: mapTicket(updatedTicket2),
        station: updatedStation2,
        refillLog: insertedLog ? mapRefillLog(insertedLog) : void 0
      };
    }
    const nextStatusMap = {
      CALL: "CALLED",
      CHECK_IN: "CHECKED_IN",
      START_REFUEL: "REFUELING",
      NO_SHOW: "NO_SHOW"
    };
    const nextStatus = nextStatusMap[action];
    const { data: updatedTicket } = await sb.from("queue_tickets").update({
      status: nextStatus,
      checked_in_at: action === "CHECK_IN" || action === "START_REFUEL" ? ticket.checkedInAt ?? nowIso : ticket.checkedInAt,
      arrival_window: action === "CALL" ? "Proceed Now (Within 10 min)" : ticket.arrivalWindow,
      updated_at: nowIso
    }).eq("id", ticketId).select("*").single();
    const updatedStation = await recalculateStation(sb, ticket.stationId);
    await emitSyncEvent(sb, {
      type: `TICKET_${nextStatus}`,
      actor: "COORDINATOR",
      summary: `Coordinator marked ${ticket.ticketNumber} (${ticket.plateNumber}) as ${nextStatus}`,
      stationId: ticket.stationId,
      ticketId: ticket.id,
      driverId: ticket.driverId,
      payload: { ticketNumber: ticket.ticketNumber, plateNumber: ticket.plateNumber, status: nextStatus, coordinatorName }
    });
    realtimeBus.publish({ kind: "TICKET_UPDATED", stationId: ticket.stationId, ticketId: ticket.id, driverId: ticket.driverId });
    return { ticket: mapTicket(updatedTicket), station: updatedStation };
  },
  async callNextWaitingDriver(stationId, coordinatorName) {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: nextWaiting } = await sb.from("queue_tickets").select("id").eq("station_id", stationId).eq("status", "WAITING").order("created_at", { ascending: true }).limit(1).maybeSingle();
    if (!nextWaiting) {
      return { error: "No waiting drivers in this station queue.", statusCode: 404 };
    }
    return await this.transitionQueueTicket(String(nextWaiting.id), "CALL", coordinatorName);
  },
  async listRefillAuditLogs() {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from("refill_logs").select("*, drivers(full_name, phone_number)").order("timestamp", { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapRefillLog);
  },
  async listDriversOverview() {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from("drivers").select("*").order("is_daily_locked", { ascending: false }).order("full_name", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapDriver);
  },
  async lookupDriverByPlateOrPhone(query) {
    await this.ensureSeeded();
    const cleaned = query.trim();
    if (!cleaned) return { drivers: [], logs: [] };
    const sb = getClient();
    const { data: matched } = await sb.from("drivers").select("*").or(`plate_number.ilike.%${cleaned}%,phone_number.ilike.%${cleaned}%,full_name.ilike.%${cleaned}%`).limit(20);
    const matchedDrivers = (matched ?? []).map(mapDriver);
    if (matchedDrivers.length === 0) return { drivers: [], logs: [] };
    const { data: logs } = await sb.from("refill_logs").select("*, drivers(full_name, phone_number)").in("driver_id", matchedDrivers.map((d) => d.id)).order("timestamp", { ascending: false }).limit(30);
    return { drivers: matchedDrivers, logs: (logs ?? []).map(mapRefillLog) };
  },
  async overrideDriverDailyLock(driverId, reason, coordinatorName) {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: driverRow } = await sb.from("drivers").select("*").eq("id", driverId).maybeSingle();
    if (!driverRow) return { error: "Driver record not found.", statusCode: 404 };
    const todayEAT = getTodayEAT();
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { data: updatedDriver } = await sb.from("drivers").update({
      daily_refill_count: 0,
      is_daily_locked: false,
      coordinator_override_active: true,
      status: "ACTIVE",
      updated_at: nowIso
    }).eq("id", driverId).select("*").single();
    const { data: overrideLog } = await sb.from("refill_logs").insert({
      id: `log-${crypto.randomUUID()}`,
      driver_id: driverId,
      user_id: driverRow.user_id ?? null,
      plate_number: driverRow.plate_number,
      station_id: "station-01",
      station_name: "Hawassa City Coordinator Override",
      ticket_number: "OVERRIDE",
      receipt_code: `OVR-${todayEAT.replace(/-/g, "").slice(-4)}`,
      fuel_type: "BENZINE",
      liters_estimate: 0,
      refill_date_eat: todayEAT,
      verified_by_coordinator: coordinatorName,
      override_reason: reason.trim(),
      is_override: true,
      timestamp: nowIso
    }).select("*").single();
    await emitSyncEvent(sb, {
      type: "DAILY_LOCK_OVERRIDDEN",
      actor: "COORDINATOR",
      summary: `Coordinator granted daily refill quota override for ${driverRow.plate_number} (1/1 Eligible)`,
      stationId: "CITY_WIDE",
      driverId,
      payload: {
        plateNumber: driverRow.plate_number,
        reason: reason.trim(),
        overriddenBy: coordinatorName,
        refillDateEAT: todayEAT
      }
    });
    realtimeBus.publish({ kind: "DRIVER_UPDATED", driverId });
    return { driver: mapDriver(updatedDriver), overrideLog: mapRefillLog(overrideLog) };
  },
  async listSyncEvents() {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from("sync_events").select("*").order("timestamp", { ascending: false }).limit(40);
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapSyncEvent);
  },
  async listIssueReports() {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from("issue_reports").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapIssueReport);
  },
  async getOrCreateDriverByAuth(userId, defaultName, defaultPhone) {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: existing } = await sb.from("drivers").select("*").or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    if (existing) return mapDriver(existing);
    const id = `drv-${userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28) || crypto.randomUUID().slice(0, 8)}`;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { data: inserted, error } = await sb.from("drivers").insert({
      id,
      user_id: userId,
      full_name: defaultName.trim().slice(0, 60) || "Hawassa Driver",
      phone_number: defaultPhone?.trim() || "+251900000000",
      plate_number: "ET-3-PENDING",
      vehicle_type: "SEDAN",
      daily_refill_count: 0,
      last_refill_date: null,
      is_daily_locked: false,
      coordinator_override_active: false,
      onboarding_completed: false,
      status: "ACTIVE",
      created_at: nowIso,
      updated_at: nowIso
    }).select("*").single();
    if (error) throw new Error(error.message);
    realtimeBus.publish({ kind: "DRIVER_UPDATED", driverId: id, userId });
    return mapDriver(inserted);
  },
  async saveDriverProfile(userId, input) {
    const sb = getClient();
    const current = await this.getOrCreateDriverByAuth(userId, input.fullName, input.phoneNumber);
    const { data: updated, error } = await sb.from("drivers").update({
      full_name: input.fullName.trim(),
      phone_number: input.phoneNumber.trim(),
      plate_number: input.plateNumber.trim().toUpperCase(),
      vehicle_type: input.vehicleType,
      onboarding_completed: true,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    }).eq("id", current.id).select("*").single();
    if (error) throw new Error(error.message);
    realtimeBus.publish({ kind: "DRIVER_UPDATED", driverId: current.id, userId });
    return mapDriver(updated);
  },
  async getDriverBootstrap(userId, defaultName) {
    const sb = getClient();
    const driver = await this.getOrCreateDriverByAuth(userId, defaultName);
    const stations = await this.listStations();
    const { data: tickets } = await sb.from("queue_tickets").select("*").or(`driver_id.eq.${driver.id},user_id.eq.${userId}`).order("created_at", { ascending: false });
    const { data: logs } = await sb.from("refill_logs").select("*, drivers(full_name, phone_number)").or(`driver_id.eq.${driver.id},user_id.eq.${userId}`).order("timestamp", { ascending: false }).limit(30);
    const { data: events } = await sb.from("sync_events").select("*").order("timestamp", { ascending: false }).limit(25);
    return {
      driver,
      stations,
      tickets: (tickets ?? []).map(mapTicket),
      refillLogs: (logs ?? []).map(mapRefillLog),
      syncEvents: (events ?? []).map(mapSyncEvent)
    };
  },
  async joinDriverQueue(userId, stationId, fuelType) {
    await this.ensureSeeded();
    const sb = getClient();
    const todayEAT = getTodayEAT();
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { data: driverRow } = await sb.from("drivers").select("*").or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    if (!driverRow) return { error: "Driver profile not found.", statusCode: 404 };
    const driver = mapDriver(driverRow);
    const normalizedPlate = driver.plateNumber.trim().toUpperCase();
    const { data: plateDrivers } = await sb.from("drivers").select("*").ilike("plate_number", normalizedPlate);
    const lockedToday = (plateDrivers ?? []).some(
      (d) => Boolean(d.is_daily_locked) && String(d.last_refill_date || "") === todayEAT
    );
    if (lockedToday || driver.isDailyLocked && driver.lastRefillDate === todayEAT) {
      return { error: "Daily refill limit reached (0/1 remaining today). Resets at midnight EAT.", statusCode: 409 };
    }
    const { data: existingActive } = await sb.from("queue_tickets").select("id, ticket_number, station_name").ilike("plate_number", normalizedPlate).in("status", ["WAITING", "CALLED", "CHECKED_IN", "REFUELING"]).limit(1).maybeSingle();
    if (existingActive) {
      return {
        error: `You already have an active queue pass (${existingActive.ticket_number}) at ${existingActive.station_name}.`,
        statusCode: 409
      };
    }
    const { data: stationRow } = await sb.from("stations").select("*").eq("id", stationId).maybeSingle();
    if (!stationRow) return { error: "Station not found.", statusCode: 404 };
    const station = mapStation(stationRow);
    if (!station.isOpen || station.fuelStatus === "OUT_OF_STOCK") {
      return { error: `${station.name} is currently unavailable.`, statusCode: 409 };
    }
    const ticketNum = Math.min(9999, Math.max(1, station.nextTicketNumber ?? station.activeQueueCount + 1));
    const ticketNumber = `#Q-${String(ticketNum).padStart(3, "0")}`;
    const waitMins = Math.max(4, (station.activeQueueCount + 1) * station.minutesPerCar);
    const arrivalWindow = computeArrivalWindowEAT(waitMins);
    const ticketId = `tkt-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const { data: inserted, error } = await sb.from("queue_tickets").insert({
      id: ticketId,
      ticket_number: ticketNumber,
      queue_number: ticketNum,
      driver_id: driver.id,
      user_id: userId,
      driver_name: driver.fullName,
      plate_number: driver.plateNumber,
      phone_number: driver.phoneNumber,
      station_id: station.id,
      station_name: station.name,
      station_area: station.area,
      fuel_type: fuelType,
      estimated_wait_minutes: waitMins,
      current_serving_number: station.currentServingSeq ?? 1,
      quota_date_eat: todayEAT,
      status: "WAITING",
      arrival_window: arrivalWindow,
      created_at: nowIso,
      updated_at: nowIso
    }).select("*").single();
    if (error) return { error: error.message, statusCode: 409 };
    await sb.from("stations").update({ next_ticket_number: Math.min(9999, ticketNum + 1) }).eq("id", station.id);
    const updatedStation = await recalculateStation(sb, station.id) ?? station;
    await emitSyncEvent(sb, {
      type: "DRIVER_JOINED_QUEUE",
      actor: "DRIVER",
      summary: `Driver ${driver.plateNumber} joined ${station.name} (${ticketNumber})`,
      stationId: station.id,
      ticketId,
      driverId: driver.id,
      payload: { ticketNumber, plateNumber: driver.plateNumber, driverName: driver.fullName, fuelType, arrivalWindow }
    });
    realtimeBus.publish({ kind: "TICKET_UPDATED", stationId: station.id, ticketId, driverId: driver.id, userId });
    return { ticket: mapTicket(inserted), station: updatedStation };
  },
  async advanceDriverTicket(userId, ticketId, newStatus) {
    const sb = getClient();
    const { data: ticketRow } = await sb.from("queue_tickets").select("*").eq("id", ticketId).maybeSingle();
    if (!ticketRow) return { error: "Queue ticket not found.", statusCode: 404 };
    const ticket = mapTicket(ticketRow);
    if (newStatus === "COMPLETED") {
      return await this.transitionQueueTicket(ticketId, "COMPLETE", `Driver Self-Check (${ticket.plateNumber})`);
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const { data: updated } = await sb.from("queue_tickets").update({
      status: newStatus,
      checked_in_at: newStatus === "CHECKED_IN" || newStatus === "REFUELING" ? ticket.checkedInAt ?? nowIso : ticket.checkedInAt,
      updated_at: nowIso
    }).eq("id", ticketId).select("*").single();
    const updatedStation = await recalculateStation(sb, ticket.stationId);
    await emitSyncEvent(sb, {
      type: newStatus === "CANCELLED" ? "QUEUE_CANCELLED" : `DRIVER_MARKED_${newStatus}`,
      actor: "DRIVER",
      summary: `Driver ${ticket.ticketNumber} (${ticket.plateNumber}) marked ${newStatus}`,
      stationId: ticket.stationId,
      ticketId: ticket.id,
      driverId: ticket.driverId,
      payload: { ticketNumber: ticket.ticketNumber, plateNumber: ticket.plateNumber, status: newStatus }
    });
    realtimeBus.publish({ kind: "TICKET_UPDATED", stationId: ticket.stationId, ticketId: ticket.id, driverId: ticket.driverId, userId });
    return { ticket: mapTicket(updated), station: updatedStation };
  },
  async reportStationIssue(userId, stationId, category, notes) {
    const sb = getClient();
    const { data: driverRow } = await sb.from("drivers").select("*").or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    const { data: stationRow } = await sb.from("stations").select("*").eq("id", stationId).maybeSingle();
    if (!stationRow) return { error: "Station not found.", statusCode: 404 };
    const reportId = `rep-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const driverId = driverRow ? String(driverRow.id) : userId;
    const plateNumber = driverRow ? String(driverRow.plate_number) : "UNKNOWN";
    const { data: inserted } = await sb.from("issue_reports").insert({
      id: reportId,
      driver_id: driverId,
      user_id: userId,
      plate_number: plateNumber,
      station_id: stationId,
      station_name: stationRow.name,
      category,
      notes: notes.trim(),
      status: "SUBMITTED",
      created_at: nowIso
    }).select("*").single();
    await emitSyncEvent(sb, {
      type: "ISSUE_REPORTED",
      actor: "DRIVER",
      summary: `Driver ${plateNumber} reported ${category} at ${stationRow.name}: ${notes.trim()}`,
      stationId,
      driverId,
      payload: { category, notes: notes.trim(), plateNumber }
    });
    realtimeBus.publish({ kind: "ISSUE_REPORTED", stationId, driverId, userId });
    return { report: mapIssueReport(inserted) };
  }
};

// src/db/repositories.ts
var cachedSqliteStore = null;
async function getStore() {
  if (isSupabaseConfigured()) {
    return supabaseStore;
  }
  if (process.env.VERCEL) {
    throw new Error(
      "Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Project Settings -> Environment Variables and redeploy."
    );
  }
  if (!cachedSqliteStore) {
    const mod = await Promise.resolve().then(() => (init_sqliteStore(), sqliteStore_exports));
    cachedSqliteStore = mod.sqliteStore;
  }
  return cachedSqliteStore;
}
function getActiveStorageMode() {
  if (isSupabaseConfigured()) return "SUPABASE_REALTIME";
  if (process.env.VERCEL) return "SUPABASE_ENV_MISSING";
  return "SQLITE_SHARED_HUB";
}
var ensureSeeded = async () => (await getStore()).ensureSeeded();
var getOrCreateCoordinatorUser = async (uid, email, displayName) => (await getStore()).getOrCreateCoordinatorUser(uid, email, displayName);
var updateCoordinatorProfile = async (uid, input) => (await getStore()).updateCoordinatorProfile(uid, input);
var listStations = async () => (await getStore()).listStations();
var updateStationControls = async (stationId, patch, coordinatorName) => (await getStore()).updateStationControls(stationId, patch, coordinatorName);
var listQueueTickets = async (stationId) => (await getStore()).listQueueTickets(stationId);
var transitionQueueTicket = async (ticketId, action, coordinatorName) => (await getStore()).transitionQueueTicket(ticketId, action, coordinatorName);
var callNextWaitingDriver = async (stationId, coordinatorName) => (await getStore()).callNextWaitingDriver(stationId, coordinatorName);
var listRefillAuditLogs = async () => (await getStore()).listRefillAuditLogs();
var lookupDriverByPlateOrPhone = async (query) => (await getStore()).lookupDriverByPlateOrPhone(query);
var listDriversOverview = async () => (await getStore()).listDriversOverview();
var overrideDriverDailyLock = async (driverId, reason, coordinatorName) => (await getStore()).overrideDriverDailyLock(driverId, reason, coordinatorName);
var listSyncEvents = async () => (await getStore()).listSyncEvents();
var listIssueReports = async () => (await getStore()).listIssueReports();
var saveDriverProfile = async (userId, input) => (await getStore()).saveDriverProfile(userId, input);
var getDriverBootstrap = async (userId, defaultName) => (await getStore()).getDriverBootstrap(userId, defaultName);
var joinDriverQueue = async (userId, stationId, fuelType) => (await getStore()).joinDriverQueue(userId, stationId, fuelType);
var advanceDriverTicket = async (userId, ticketId, newStatus) => (await getStore()).advanceDriverTicket(userId, ticketId, newStatus);
var reportStationIssue = async (userId, stationId, category, notes) => (await getStore()).reportStationIssue(userId, stationId, category, notes);

// src/middleware/auth.ts
import crypto3 from "node:crypto";

// src/lib/firebase-admin.ts
import fs2 from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
function resolveFirebaseProjectId() {
  if (process.env.FIREBASE_PROJECT_ID?.trim()) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  try {
    const dir = path2.dirname(fileURLToPath(import.meta.url));
    const configPath = path2.resolve(dir, "../../firebase-applet-config.json");
    if (fs2.existsSync(configPath)) {
      const parsed = JSON.parse(fs2.readFileSync(configPath, "utf8"));
      if (parsed.projectId) return parsed.projectId;
    }
  } catch {
  }
  return "plated-channel-njlsj";
}
if (!getApps().length) {
  initializeApp({
    projectId: resolveFirebaseProjectId()
  });
}
var adminAuth = getAuth();

// src/middleware/auth.ts
var LOCAL_SECRET = process.env.FAWLESHO_SESSION_SECRET?.trim() || crypto3.createHash("sha256").update(`fawlesho-hawassa-local-hub-${process.cwd()}`).digest("hex");
function issueLocalSessionToken(payload) {
  const data = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1e3
  };
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = crypto3.createHmac("sha256", LOCAL_SECRET).update(encoded).digest("base64url");
  return `local:${encoded}.${sig}`;
}
function verifyLocalSessionToken(token) {
  if (!token.startsWith("local:")) return null;
  const raw = token.slice("local:".length);
  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expected = crypto3.createHmac("sha256", LOCAL_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto3.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed.uid || parsed.exp && parsed.exp < Date.now()) {
      return null;
    }
    return {
      uid: parsed.uid,
      email: parsed.email,
      name: parsed.name,
      roleHint: parsed.roleHint,
      authSource: "local"
    };
  } catch {
    return null;
  }
}
async function verifyBearerOrQueryToken(token) {
  const localUser = verifyLocalSessionToken(token);
  if (localUser) return localUser;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      name: decoded.name,
      authSource: "firebase"
    };
  } catch {
    return null;
  }
}
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const queryToken = typeof req.query.token === "string" ? req.query.token : "";
  const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split("Bearer ")[1] : queryToken;
  if (!token) {
    return res.status(401).json({ error: "Unauthorized: Missing token" });
  }
  const verified = await verifyBearerOrQueryToken(token);
  if (!verified) {
    return res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
  req.user = verified;
  next();
};

// src/app.ts
var VALID_FUEL_STATUSES = /* @__PURE__ */ new Set(["AVAILABLE", "LIMITED", "OUT_OF_STOCK"]);
var VALID_ROLES = /* @__PURE__ */ new Set(["STATION_COORDINATOR", "CITY_SUPERVISOR"]);
var VALID_TICKET_ACTIONS = /* @__PURE__ */ new Set([
  "CALL",
  "CHECK_IN",
  "START_REFUEL",
  "COMPLETE",
  "NO_SHOW"
]);
var VALID_DRIVER_ACTIONS = /* @__PURE__ */ new Set([
  "CHECK_IN",
  "REFUELING",
  "COMPLETED",
  "CANCELLED"
]);
var VALID_FUEL_TYPES = /* @__PURE__ */ new Set(["BENZINE", "DIESEL"]);
var VALID_VEHICLE_TYPES = /* @__PURE__ */ new Set([
  "SEDAN",
  "BAJAJ",
  "MINIBUS",
  "SUV_PICKUP",
  "TRUCK",
  "MOTORCYCLE"
]);
var VALID_ISSUE_CATEGORIES = /* @__PURE__ */ new Set([
  "ROAD_BLOCKED",
  "PUMP_DOWN",
  "FUEL_EMPTY",
  "QUEUE_MISMATCH",
  "OTHER"
]);
async function createCoordinatorApp() {
  try {
    await ensureSeeded();
  } catch (err) {
    console.error("Initial seed check failed:", err);
  }
  const app = express();
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    } else {
      res.setHeader("Access-Control-Allow-Origin", "*");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json({ limit: "256kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "fawlesho-coordinator-portal",
      storageMode: getActiveStorageMode(),
      realtimeClients: realtimeBus.clientCount
    });
  });
  app.post("/api/auth/local-session", async (req, res) => {
    try {
      const { roleHint, name, phoneNumber, email } = req.body ?? {};
      const role = roleHint === "DRIVER" ? "DRIVER" : "COORDINATOR";
      const cleanName = typeof name === "string" && name.trim().length >= 2 ? name.trim().slice(0, 60) : role === "DRIVER" ? "Hawassa Driver" : "Hawassa Coordinator";
      const cleanPhone = typeof phoneNumber === "string" && phoneNumber.trim() ? phoneNumber.trim().replace(/\s+/g, "") : "";
      const cleanEmail = typeof email === "string" && email.trim() ? email.trim().toLowerCase() : role === "DRIVER" ? `${cleanPhone || "driver"}@driver.fawlesho.local` : `coordinator@fawlesho.local`;
      const identitySeed = role === "DRIVER" ? `drv-lan-${cleanPhone || cleanName.toLowerCase().replace(/[^a-z0-9]/g, "")}` : `coord-lan-${cleanEmail}`;
      const uid = identitySeed.length > 10 ? identitySeed.slice(0, 48) : `lan-${crypto4.randomUUID().slice(0, 12)}`;
      const token = issueLocalSessionToken({
        uid,
        email: cleanEmail,
        name: cleanName,
        roleHint: role
      });
      res.json({
        token,
        user: {
          uid,
          email: cleanEmail,
          displayName: cleanName,
          roleHint: role
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create local session";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/realtime/stream", requireAuth, (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
    const hello = {
      kind: "CONNECTED",
      storageMode: getActiveStorageMode(),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    res.write(`event: connected
data: ${JSON.stringify(hello)}

`);
    const detach = realtimeBus.addClient(res);
    req.on("close", () => {
      detach();
    });
  });
  app.get("/api/coordinator/profile", requireAuth, async (req, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || "coordinator@fawlesho.et";
      if (!uid) {
        return res.status(401).json({ error: "Invalid coordinator session" });
      }
      const user = await getOrCreateCoordinatorUser(uid, email, req.user?.name);
      res.json({ profile: user });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load profile";
      res.status(500).json({ error: message });
    }
  });
  app.put("/api/coordinator/profile", requireAuth, async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ error: "Invalid coordinator session" });
      }
      const { fullName, badgeOrPhone, role, assignedStationId } = req.body ?? {};
      if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 80) {
        return res.status(400).json({ error: "Coordinator name must be between 2 and 80 characters." });
      }
      if (typeof badgeOrPhone !== "string" || badgeOrPhone.trim().length > 40) {
        return res.status(400).json({ error: "Phone or ID badge must be 40 characters or fewer." });
      }
      if (typeof role !== "string" || !VALID_ROLES.has(role)) {
        return res.status(400).json({ error: "Invalid coordinator role." });
      }
      if (role === "STATION_COORDINATOR" && (typeof assignedStationId !== "string" || !assignedStationId.startsWith("station-"))) {
        return res.status(400).json({ error: "Please select a valid assigned Hawassa station." });
      }
      const email = req.user?.email || "coordinator@fawlesho.et";
      await getOrCreateCoordinatorUser(uid, email, fullName.trim());
      const updated = await updateCoordinatorProfile(uid, {
        fullName: fullName.trim(),
        badgeOrPhone: badgeOrPhone.trim(),
        role,
        assignedStationId: role === "CITY_SUPERVISOR" ? null : assignedStationId
      });
      res.json({ profile: updated });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update profile";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/stations", requireAuth, async (_req, res) => {
    try {
      const data = await listStations();
      res.json({ stations: data });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load stations";
      res.status(500).json({ error: message });
    }
  });
  app.patch("/api/stations/:stationId", requireAuth, async (req, res) => {
    try {
      const stationId = String(req.params.stationId);
      const {
        isOpen,
        fuelStatus,
        maxQueueCapacity,
        minutesPerCar,
        coordinatorName,
        coordinatorNote
      } = req.body ?? {};
      const patch = {};
      if (typeof isOpen === "boolean") {
        patch.isOpen = isOpen;
      }
      if (fuelStatus !== void 0) {
        if (typeof fuelStatus !== "string" || !VALID_FUEL_STATUSES.has(fuelStatus)) {
          return res.status(400).json({ error: "Invalid fuel status value." });
        }
        patch.fuelStatus = fuelStatus;
      }
      if (maxQueueCapacity !== void 0) {
        const cap = Number(maxQueueCapacity);
        if (!Number.isInteger(cap) || cap < 5 || cap > 200) {
          return res.status(400).json({ error: "Max queue capacity must be an integer between 5 and 200." });
        }
        patch.maxQueueCapacity = cap;
      }
      if (minutesPerCar !== void 0) {
        const mins = Number(minutesPerCar);
        if (!Number.isInteger(mins) || mins < 1 || mins > 30) {
          return res.status(400).json({ error: "Minutes per car must be an integer between 1 and 30." });
        }
        patch.minutesPerCar = mins;
      }
      if (coordinatorNote !== void 0) {
        patch.coordinatorNote = typeof coordinatorNote === "string" && coordinatorNote.trim() ? coordinatorNote.trim().slice(0, 200) : null;
      }
      const actorName = typeof coordinatorName === "string" && coordinatorName.trim() ? coordinatorName.trim() : req.user?.name || req.user?.email || "Coordinator";
      const updated = await updateStationControls(stationId, patch, actorName);
      if (!updated) {
        return res.status(404).json({ error: "Station not found." });
      }
      res.json({ station: updated });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update station";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/queue", requireAuth, async (req, res) => {
    try {
      const stationId = typeof req.query.stationId === "string" && req.query.stationId.trim() ? req.query.stationId.trim() : void 0;
      const tickets = await listQueueTickets(stationId);
      res.json({ tickets });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load queue";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/queue/:stationId/call-next", requireAuth, async (req, res) => {
    try {
      const stationId = String(req.params.stationId);
      const actorName = typeof req.body?.coordinatorName === "string" && req.body.coordinatorName.trim() ? req.body.coordinatorName.trim() : req.user?.name || req.user?.email || "Coordinator";
      const result = await callNextWaitingDriver(stationId, actorName);
      if ("error" in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to call next driver";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/queue/tickets/:ticketId/action", requireAuth, async (req, res) => {
    try {
      const ticketId = String(req.params.ticketId);
      const { action, coordinatorName } = req.body ?? {};
      if (typeof action !== "string" || !VALID_TICKET_ACTIONS.has(action)) {
        return res.status(400).json({ error: "Invalid queue ticket action." });
      }
      const actorName = typeof coordinatorName === "string" && coordinatorName.trim() ? coordinatorName.trim() : req.user?.name || req.user?.email || "Coordinator";
      const result = await transitionQueueTicket(
        ticketId,
        action,
        actorName
      );
      if ("error" in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update ticket";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/refills/logs", requireAuth, async (_req, res) => {
    try {
      const logs = await listRefillAuditLogs();
      res.json({ logs });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load refill logs";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/drivers", requireAuth, async (_req, res) => {
    try {
      const list = await listDriversOverview();
      res.json({ drivers: list });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load drivers";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/drivers/lookup", requireAuth, async (req, res) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q : "";
      if (q.length > 60) {
        return res.status(400).json({ error: "Search query too long." });
      }
      const result = await lookupDriverByPlateOrPhone(q);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to search drivers";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/drivers/:driverId/override", requireAuth, async (req, res) => {
    try {
      const driverId = String(req.params.driverId);
      const { reason, coordinatorName } = req.body ?? {};
      if (typeof reason !== "string" || reason.trim().length < 5 || reason.trim().length > 240) {
        return res.status(400).json({ error: "Emergency override reason must be between 5 and 240 characters." });
      }
      const actorName = typeof coordinatorName === "string" && coordinatorName.trim() ? coordinatorName.trim() : req.user?.name || req.user?.email || "Coordinator";
      const result = await overrideDriverDailyLock(driverId, reason, actorName);
      if ("error" in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to override daily lock";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/sync-events", requireAuth, async (_req, res) => {
    try {
      const events = await listSyncEvents();
      res.json({ events });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load sync events";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/issues", requireAuth, async (_req, res) => {
    try {
      const reports = await listIssueReports();
      res.json({ reports });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load issue reports";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/driver/bootstrap", requireAuth, async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Driver authentication required." });
      const data = await getDriverBootstrap(uid, req.user?.name || "Hawassa Driver");
      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to sync driver state";
      res.status(500).json({ error: message });
    }
  });
  app.put("/api/driver/profile", requireAuth, async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Driver authentication required." });
      const { fullName, phoneNumber, plateNumber, vehicleType } = req.body ?? {};
      if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 60) {
        return res.status(400).json({ error: "Driver name must be 2\u201360 characters." });
      }
      if (typeof phoneNumber !== "string" || !phoneNumber.trim().startsWith("+251") || phoneNumber.trim().length < 11) {
        return res.status(400).json({ error: "Enter a valid Ethiopian phone number (+251...)." });
      }
      if (typeof plateNumber !== "string" || plateNumber.trim().length < 3 || plateNumber.trim().length > 20) {
        return res.status(400).json({ error: "Enter a valid vehicle plate number." });
      }
      if (typeof vehicleType !== "string" || !VALID_VEHICLE_TYPES.has(vehicleType)) {
        return res.status(400).json({ error: "Invalid vehicle category." });
      }
      const driver = await saveDriverProfile(uid, {
        fullName,
        phoneNumber,
        plateNumber,
        vehicleType
      });
      res.json({ driver });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save driver profile";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/driver/queue/join", requireAuth, async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Driver authentication required." });
      const { stationId, fuelType } = req.body ?? {};
      if (typeof stationId !== "string" || !stationId.trim()) {
        return res.status(400).json({ error: "Station ID is required." });
      }
      const chosenFuel = typeof fuelType === "string" && VALID_FUEL_TYPES.has(fuelType) ? fuelType : "BENZINE";
      const result = await joinDriverQueue(uid, stationId.trim(), chosenFuel);
      if ("error" in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not join virtual queue";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/driver/tickets/:ticketId/advance", requireAuth, async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Driver authentication required." });
      const ticketId = String(req.params.ticketId);
      const { status } = req.body ?? {};
      if (typeof status !== "string" || !VALID_DRIVER_ACTIONS.has(status)) {
        return res.status(400).json({ error: "Invalid driver ticket status transition." });
      }
      const result = await advanceDriverTicket(
        uid,
        ticketId,
        status
      );
      if ("error" in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update pass status";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/driver/issues", requireAuth, async (req, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Driver authentication required." });
      const { stationId, category, notes } = req.body ?? {};
      if (typeof stationId !== "string" || !stationId.trim()) {
        return res.status(400).json({ error: "Station ID is required." });
      }
      if (typeof category !== "string" || !VALID_ISSUE_CATEGORIES.has(category)) {
        return res.status(400).json({ error: "Invalid issue category." });
      }
      if (typeof notes !== "string") {
        return res.status(400).json({ error: "Notes are required." });
      }
      const result = await reportStationIssue(
        uid,
        stationId.trim(),
        category,
        notes
      );
      if ("error" in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to report issue";
      res.status(500).json({ error: message });
    }
  });
  return app;
}

// src/vercel-entry.ts
var appPromise = null;
async function handler(req, res) {
  if (!appPromise) {
    appPromise = createCoordinatorApp();
  }
  const app = await appPromise;
  return app(req, res);
}
export {
  handler as default
};
