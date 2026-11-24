import { notFound } from "next/navigation";
import { AvatarDemo } from "./avatar-demo";

export default function AvatarDevPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <AvatarDemo />;
}
