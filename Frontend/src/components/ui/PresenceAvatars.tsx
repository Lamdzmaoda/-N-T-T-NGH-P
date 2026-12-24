import { motion } from "motion/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export interface PresenceMember {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

interface PresenceAvatarsProps {
  members: PresenceMember[];
  max?: number;
  className?: string;
}

export function PresenceAvatars({ members, max = 5, className }: PresenceAvatarsProps) {
  const visible = members.slice(0, max);
  const extra = Math.max(0, members.length - max);

  return (
    <div className={cn("flex items-center -space-x-2", className)}>
      {visible.map((member) => {
        const initials = (member.name || "?").trim().charAt(0).toUpperCase();
        return (
          <motion.div
            key={member.id}
            whileHover={{ y: -4, scale: 1.12, zIndex: 20 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            title={member.name}
            className="relative rounded-full ring-2 ring-card"
          >
            <Avatar className="size-8">
              <AvatarImage src={member.avatarUrl || undefined} alt={member.name} className="object-cover" />
              <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
          </motion.div>
        );
      })}
      {extra > 0 && (
        <span className="relative z-10 flex size-8 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground ring-2 ring-card">
          +{extra}
        </span>
      )}
    </div>
  );
}
