export type Role = "Admin" | "User";

export interface AppUser {
  id: number;
  username: string;
  email: string;
  role: Role;
  is_superuser: boolean;
  is_active: boolean;
  date_joined: string;
}

export type BreachType =
  | "HIGH_TEMPERATURE"
  | "LOW_TEMPERATURE"
  | "HIGH_HUMIDITY"
  | "HIGH_SHOCK";

export type BreachStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";

export type CommandType = "TURN_COOLING_ON" | "SOUND_BUZZER";

export type CommandStatus = "PENDING" | "ACKNOWLEDGED" | "FAILED";

export interface SensorReading {
  id: number;
  event_id: string;
  device_id: string;
  temperature: number;
  humidity: number;
  shock: number;
  recorded_at: string;
  received_at: string;
}

export interface Breach {
  id: number;
  reading: number;
  breach_type: BreachType;
  measured_value: number;
  threshold_value: number;
  status: BreachStatus;
  opened_at: string;
  last_detected_at: string;
  resolved_at: string | null;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
}

export interface ActuationCommand {
  id: number;
  breach: number;
  command_type: CommandType;
  status: CommandStatus;
  created_at: string;
  acknowledged_at: string | null;
  failure_reason: string;
}

export interface ThresholdConfig {
  minimum_temperature: number;
  maximum_temperature: number;
  maximum_humidity: number;
  maximum_shock: number;
  actuation_enabled: boolean;
  updated_at: string;
}
