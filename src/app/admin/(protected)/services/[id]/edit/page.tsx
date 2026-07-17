import { notFound } from "next/navigation";
import { getBookingServiceById } from "@/lib/data/booking-services";
import { ServiceForm } from "../../service-form";
import { updateServiceAction } from "../../actions";

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const service = await getBookingServiceById(id);
  if (!service) {
    notFound();
  }

  const boundAction = updateServiceAction.bind(null, id);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit {service.name}</h1>
      <ServiceForm action={boundAction} defaults={service} submitLabel="Save changes" />
    </div>
  );
}
