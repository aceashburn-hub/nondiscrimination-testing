import { AddPlan } from "@/components/AddPlan";
import { db } from "@/lib/data";

export default function Add() {
  return <AddPlan canSave={Boolean(db())} />;
}
