"use client";

import { LatencyChart, type LatencySample } from "../motion/latency-chart";
import {
  ConversionFunnel,
  type FunnelStage,
} from "../motion/conversion-funnel";
import {
  CohortRetention,
  type RetentionCohort,
} from "../motion/cohort-retention";

type Metrics = {
  samples: LatencySample[];
  stages: FunnelStage[];
  cohorts: RetentionCohort[];
};

export default function MetricsWorkspace({ data }: { data?: Metrics }) {
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <div className="min-w-0 lg:col-span-2">
        <LatencyChart samples={data?.samples} className="w-full" />
      </div>
      <ConversionFunnel stages={data?.stages} className="w-full" />
      <CohortRetention cohorts={data?.cohorts} className="w-full" />
    </div>
  );
}
