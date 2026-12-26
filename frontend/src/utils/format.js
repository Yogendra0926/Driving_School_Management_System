export function today(days = 0) {
  return new Date(Date.now() + 19800000 + 86400000 * days)
    .toISOString()
    .slice(0, 10);
}

export function when(s) {
  return s?.replace("T", " ").slice(0, 16) || "—";
}

export function inr(n) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Number(n || 0));
}

export function label(k) {
  return (
    k
      ?.replace(/([A-Z])/g, " $1")
      .replace(/^./, (a) => a.toUpperCase())
      .trim() || ""
  );
}

export function options(arr = []) {
  return arr.map((x) => [x.id, x.name]);
}

export function byId(list = [], id) {
  return list.find((x) => x.id === id);
}

export function leadFields(courses = []) {
  return [
    "name:text:Full name",
    "phone:tel:Mobile number",
    "email:email",
    ["course", options(courses)],
    "timing?:text:Preferred time",
    "pickup?:text:Pickup area",
    "notes?:area",
  ];
}
