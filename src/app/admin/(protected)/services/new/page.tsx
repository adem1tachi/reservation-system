import { ServiceForm } from "../service-form";
import { createServiceAction } from "../actions";

export default function NewServicePage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">New booking service</h1>
      <ServiceForm action={createServiceAction} submitLabel="Create service" />
    </div>
  );
}
