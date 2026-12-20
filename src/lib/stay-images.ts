import chikmagalur from "@/assets/stays/chikmagalur-hills-estate.jpg";
import coorg from "@/assets/stays/coorg-coffee-trails.jpg";
import gokarna from "@/assets/stays/gokarna-coconut-grove.jpg";
import hampi from "@/assets/stays/hampi-paddy-cottages.jpg";
import kabini from "@/assets/stays/kabini-riverside-farm.jpg";
import mandya from "@/assets/stays/mandya-sugarcane-home.jpg";
import sakleshpur from "@/assets/stays/sakleshpur-areca-farm.jpg";
import sirsi from "@/assets/stays/sirsi-spice-garden.jpg";

const images: Record<string, string> = {
  "coorg-coffee-trails": coorg,
  "sakleshpur-areca-farm": sakleshpur,
  "chikmagalur-hills-estate": chikmagalur,
  "hampi-paddy-cottages": hampi,
  "sirsi-spice-garden": sirsi,
  "mandya-sugarcane-home": mandya,
  "kabini-riverside-farm": kabini,
  "gokarna-coconut-grove": gokarna,
};

export function stayImage(slug: string): string {
  return images[slug] ?? coorg;
}
