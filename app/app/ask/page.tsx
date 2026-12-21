import { sessionId } from "@/lib/session";
import { listPlans } from "@/lib/data";
import { AskBox } from "@/components/AskBox";

export default async function Ask() {
  const plans = (await listPlans(await sessionId())).map((p) => ({ id: p.id, name: p.name }));
  return <AskBox plans={plans} />;
}
