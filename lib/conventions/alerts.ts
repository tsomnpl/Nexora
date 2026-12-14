export type ExpiryAlertLevel =
  | "EXPIRED"
  | "URGENT_7"
  | "URGENT_30"
  | "WARNING_60"
  | "NOTICE_90"
  | "OK";

export interface ConventionExpiryInfo {
  daysRemaining: number;
  alertLevel: ExpiryAlertLevel;
  alertLabel: string;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function computeConventionExpiry(
  endDate: Date | string,
  status: string,
  now: Date = new Date(),
): ConventionExpiryInfo {
  const end = typeof endDate === "string" ? new Date(endDate) : endDate;
  const startOfNowUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const startOfEndUtc = Date.UTC(
    end.getUTCFullYear(),
    end.getUTCMonth(),
    end.getUTCDate(),
  );
  const daysRemaining = Math.floor((startOfEndUtc - startOfNowUtc) / MS_PER_DAY);

  if (status === "TERMINATED") {
    return {
      daysRemaining,
      alertLevel: "OK",
      alertLabel: "Résiliée",
    };
  }

  if (daysRemaining < 0 || status === "EXPIRED") {
    return {
      daysRemaining,
      alertLevel: "EXPIRED",
      alertLabel:
        daysRemaining < 0
          ? `Expirée depuis ${Math.abs(daysRemaining)} j`
          : "Expirée",
    };
  }

  if (daysRemaining <= 7) {
    return {
      daysRemaining,
      alertLevel: "URGENT_7",
      alertLabel: `Échéance imminente (${daysRemaining} j)`,
    };
  }

  if (daysRemaining <= 30) {
    return {
      daysRemaining,
      alertLevel: "URGENT_30",
      alertLabel: `Échéance critique (${daysRemaining} j)`,
    };
  }

  if (daysRemaining <= 60) {
    return {
      daysRemaining,
      alertLevel: "WARNING_60",
      alertLabel: `Échéance sous 60 j (${daysRemaining} j)`,
    };
  }

  if (daysRemaining <= 90) {
    return {
      daysRemaining,
      alertLevel: "NOTICE_90",
      alertLabel: `Échéance sous 90 j (${daysRemaining} j)`,
    };
  }

  return {
    daysRemaining,
    alertLevel: "OK",
    alertLabel: `${daysRemaining} j restants`,
  };
}
