import { createFileRoute } from "@tanstack/react-router";
import { IQLanding, iqHead } from "@/components/IQLanding";
import { IQ_BY_PATH } from "@/lib/iq-catalog";
import { applyIqCopy } from "@/lib/messaging";
import { getGemiqMessaging } from "@/lib/messaging.functions";
import { getAccessView } from "@/lib/free-access.functions";
import { modeOf } from "@/lib/access-wording";

const product = IQ_BY_PATH["/aitransformiq"];

export const Route = createFileRoute("/aitransformiq")({
  loader: async () => {
    const [copy, access] = await Promise.all([getGemiqMessaging(), getAccessView()]);
    return { copy, access };
  },
  head: ({ loaderData }) => iqHead(applyIqCopy(product, loaderData?.copy ?? null)),
  component: Page,
});

function Page() {
  const { copy, access } = Route.useLoaderData();
  return <IQLanding product={applyIqCopy(product, copy)} mode={modeOf(access, product.key)} />;
}
