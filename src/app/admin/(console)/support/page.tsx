import { redirect } from "next/navigation";

// Support is the search box (Ctrl K) and each customer's page now; old links land on Customers.
export default function Page() {
  redirect("/admin/customers");
}
