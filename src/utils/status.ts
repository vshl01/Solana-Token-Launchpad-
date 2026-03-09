export function computeStatus(launch: any, totalPurchased: number) {
 const now = new Date();

 if (totalPurchased >= launch.totalSupply) return "SOLD_OUT";
 if (now < new Date(launch.startsAt)) return "UPCOMING";
 if (now > new Date(launch.endsAt)) return "ENDED";

 return "ACTIVE";
}