import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "cn";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

type UserAvatarProps = {
  name: string;
  src?: string | null;
  className?: string;
  size?: "default" | "sm" | "lg";
};

export function UserAvatar({
  name,
  src,
  className,
  size = "default",
}: UserAvatarProps) {
  return (
    <Avatar size={size} className={cn("bg-primary/10", className)}>
      {src ? <AvatarImage src={src} alt="" /> : null}
      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
        {initials(name) || "?"}
      </AvatarFallback>
    </Avatar>
  );
}
