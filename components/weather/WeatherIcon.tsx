"use client";

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from "lucide-react";
import { weatherCondition } from "@/lib/weather";

interface WeatherIconProps {
  code: number | null;
  isDay?: boolean | null;
  size?: number;
  className?: string;
}

export function WeatherIcon({
  code,
  isDay = true,
  size = 18,
  className,
}: WeatherIconProps) {
  const condition = weatherCondition(code);
  const night = isDay === false;

  switch (condition) {
    case "Céu limpo":
    case "Poucas nuvens":
      return night ? (
        <Moon size={size} className={className} style={{ color: "#bfdbfe" }} aria-hidden="true" />
      ) : (
        <Sun size={size} className={className} style={{ color: "#fbbf24" }} aria-hidden="true" />
      );
    case "Parcialmente nublado":
      return night ? (
        <CloudMoon size={size} className={className} style={{ color: "#93c5fd" }} aria-hidden="true" />
      ) : (
        <CloudSun size={size} className={className} style={{ color: "#f59e0b" }} aria-hidden="true" />
      );
    case "Nublado":
      return <Cloud size={size} className={className} style={{ color: "#94a3b8" }} aria-hidden="true" />;
    case "Nevoeiro":
      return <CloudFog size={size} className={className} style={{ color: "#cbd5e1" }} aria-hidden="true" />;
    case "Garoa":
      return <CloudDrizzle size={size} className={className} style={{ color: "#60a5fa" }} aria-hidden="true" />;
    case "Chuva":
    case "Pancadas de chuva":
      return <CloudRain size={size} className={className} style={{ color: "#38bdf8" }} aria-hidden="true" />;
    case "Trovoadas":
      return <CloudLightning size={size} className={className} style={{ color: "#facc15" }} aria-hidden="true" />;
    case "Neve":
      return <Snowflake size={size} className={className} style={{ color: "#e0f2fe" }} aria-hidden="true" />;
    default:
      return <Cloud size={size} className={className} style={{ color: "#94a3b8" }} aria-hidden="true" />;
  }
}
