import { ServiceForm } from "../service-form";
import { createServiceAction } from "../actions";

export default function NewServicePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New booking service</h1>
      <ServiceForm action={createServiceAction} submitLabel="Create service" />
    </div>
  );
}
