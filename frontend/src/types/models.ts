export type PlanKey = 'free' | 'pro';

export interface Plan {
    key: PlanKey;
    max_monitors: number;
    allowed_intervals: Array<number>;
    retention_days: number;
}

export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    plan: Plan;
    subscription: Subscription | null;
    monitors_count: number;
    status_page: { slug: string; is_published: boolean } | null;
}

export type BillingInterval = 'monthly' | 'yearly';

export interface Subscription {
    interval: BillingInterval | null;
    on_grace_period: boolean;
    ends_at: string | null;
    switchable: boolean;
    pending_switch: PendingSwitch | null;
}

export interface PendingSwitch {
    interval: BillingInterval | null;
    effective_at: string | null;
}

export type SwitchPreview =
    | {
          type: 'immediate';
          amount_due: number;
          currency: string;
          formatted: string;
          price_formatted: string;
          credit_formatted: string | null;
          proration_date: number;
          resumes_subscription: boolean;
      }
    | {
          type: 'scheduled';
          effective_at: string | null;
          price_formatted: string;
          resumes_subscription: boolean;
      };

export type MonitorStatus = 'pending' | 'up' | 'down';
export type HttpMethod = 'GET' | 'HEAD';
export type PauseReason = 'user' | 'plan_limit';

export interface Monitor {
    id: number;
    name: string;
    url: string;
    method: HttpMethod;
    expected_status_code: number | null;
    request_header_names: string[];
    interval_seconds: number;
    timeout_seconds: number;
    is_active: boolean;
    paused_reason: PauseReason | null;
    status: MonitorStatus;
    consecutive_failures: number;
    last_checked_at: string | null;
    next_check_at: string;
    created_at: string;
}

export type ErrorType = 'timeout' | 'dns' | 'connection' | 'tls' | 'unexpected_status' | 'blocked' | 'other';

export interface MonitorCheck {
    id: number;
    is_up: boolean;
    http_status_code: number | null;
    response_time_ms: number | null;
    error_type: ErrorType | null;
    error_type_label: string | null;
    error_message: string | null;
    checked_at: string;
}

export interface MonitorCheckedEvent {
    monitor: Monitor;
    check: MonitorCheck;
    previous_status: MonitorStatus;
}

export interface CheckTotals {
    checks_total: number;
    checks_failed: number;
    uptime_percent: number | null;
    avg_response_ms: number | null;
}

export interface PeriodTotals extends CheckTotals {
    incidents: number;
    downtime_seconds: number;
}

export interface PerformanceBucket extends CheckTotals {
    from: string;
}

export interface MonitorPerformance extends CheckTotals {
    id: number;
    name: string;
}

export interface PerformanceStats {
    available_days: number[];
    days: number;
    from: string;
    to: string;
    current: PeriodTotals;
    /** null when the period before is older than the plan's history */
    previous: PeriodTotals | null;
    series: PerformanceBucket[];
    /** Dashboard only */
    monitors?: MonitorPerformance[];
}

/** One row of /monitors/{id}/stats: a fixed window, e.g. the last 7 days */
export interface StatsWindow extends PeriodTotals {
    days: number;
    from: string;
    checks_up: number;
}

export interface Incident {
    id: number;
    started_at: string;
    resolved_at: string | null;
    is_ongoing: boolean;
    duration_seconds: number;
    error_type: ErrorType | null;
    error_type_label: string | null;
    error_message: string | null;
    /** Account-wide list only */
    monitor?: { id: number; name: string };
}

export interface StatusPageMonitor {
    id: number;
    name: string;
    /** Shown to visitors instead of the name when set */
    display_name: string | null;
}

/** The owner's own page, as the settings screen edits it */
export interface OwnStatusPage {
    title: string;
    slug: string;
    description: string | null;
    is_published: boolean;
    monitors: StatusPageMonitor[];
    updated_at: string;
}

export type OverallStatus = 'operational' | 'partial_outage' | 'major_outage' | 'no_data';
export type StatusBarLevel = 'operational' | 'minor' | 'major' | 'no_data';
export type StatusBucket = 'hour' | 'day';

/** One UTC hour or day of a monitor's history */
export interface StatusBar {
    from: string;
    uptime_percent: number | null;
    downtime_seconds: number;
    level: StatusBarLevel;
}

export interface PublicMonitor {
    name: string;
    status: MonitorStatus | 'paused';
    uptime_percent: number | null;
    bars: StatusBar[];
}

export interface PublicIncident {
    monitor: string;
    started_at: string;
    resolved_at: string | null;
}

/** What visitors see: public names, statuses and times, no URLs or error details */
export interface PublicStatusPage {
    title: string;
    description: string | null;
    is_published: boolean;
    status: OverallStatus;
    generated_at: string;
    window: {
        bucket: StatusBucket;
        from: string;
        incident_days: number;
    };
    monitors: PublicMonitor[];
    incidents: PublicIncident[];
}
