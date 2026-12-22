import { Suspense } from "react";
import { BillingAdmin } from "@/components/admin/BillingAdmin";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <BillingAdmin />
    </Suspense>
  );
}
