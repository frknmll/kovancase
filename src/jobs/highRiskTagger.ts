import cron from "node-cron";
import { prisma } from "../lib/prisma";

// Her gün saat 03:00'te çalışır
cron.schedule("0 3 * * *", async () => {
  const highRiskItems = await prisma.item.findMany({
    where: { riskScore: { gte: 80 } }
  });

  for (const item of highRiskItems) {
    if (!item.tags.includes("high-risk")) {
      await prisma.item.update({
        where: { id: item.id },
        data: { tags: [...item.tags, "high-risk"] }
      });
    }
  }
  console.log("High-risk itemlar otomatik etiketlendi.");
});
