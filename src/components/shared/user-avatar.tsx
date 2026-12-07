import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "cn";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

type UserAvatarProps = {
  name: string;
  className?: string;
  size?: "default" | "sm" | "lg";
};

export function UserAvatar({ name, className, size = "default" }: UserAvatarProps) {
  return (
    <Avatar size={size} className={cn("bg-primary/10", className)}>
      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
