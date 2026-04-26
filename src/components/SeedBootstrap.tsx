// Bootstraps demo seed data exactly once on the client.
import { useEffect } from "react";
import { seedDemoData } from "@/lib/store";

export function SeedBootstrap() {
  useEffect(() => {
    seedDemoData();
  }, []);
  return null;
}
