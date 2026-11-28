"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UserMenu() {
  const t = useTranslations("userMenu");
  const authT = useTranslations("auth");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const [dialogOpen, setDialogOpen] = useState(false);

  const schema = z
    .object({
      currentPassword: z.string().min(1, t("currentPasswordRequired")),
      newPassword: z.string().min(6, t("passwordMinimum")),
      confirmPassword: z.string().min(1, t("confirmPasswordRequired")),
    })
    .refine((value) => value.newPassword === value.confirmPassword, {
      message: t("passwordMismatch"),
      path: ["confirmPassword"],
    });
  type PasswordValues = z.infer<typeof schema>;

  const form = useForm<PasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const changePassword = useMutation({
    mutationFn: async (values: PasswordValues) => {
      await api.patch("/auth/change-password", values);
    },
    onSuccess: () => {
      toast.success(t("passwordChanged"));
      setDialogOpen(false);
      form.reset();
    },
    onError: () => toast.error(t("passwordChangeFailed")),
  });

  function signOut() {
    logout();
    queryClient.clear();
    router.replace("/login");
  }

  const initials = user?.name
    ?.split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={
          <Button variant="ghost" className="h-10 gap-2 px-2">
            <Avatar className="size-8">
              <AvatarFallback>{initials || <UserRound className="size-4" />}</AvatarFallback>
            </Avatar>
            <span className="hidden max-w-36 truncate text-sm sm:inline">{user?.name}</span>
            <ChevronDown className="hidden size-4 sm:block" />
          </Button>
        } />
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <div className="font-medium">{user?.name}</div>
              <Badge variant="secondary" className="mt-1">
                {user ? t(`roles.${user.role}`) : null}
              </Badge>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setDialogOpen(true)}>
            {t("changePassword")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={signOut} className="text-destructive focus:text-destructive">
            <LogOut className="mr-2 size-4" />
            {authT("logout")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) form.reset();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("changePassword")}</DialogTitle>
            <DialogDescription>{t("changePasswordDescription")}</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => changePassword.mutate(values))}
          >
            {([
              ["currentPassword", t("currentPassword")],
              ["newPassword", t("newPassword")],
              ["confirmPassword", t("confirmPassword")],
            ] as const).map(([field, label]) => (
              <div className="space-y-2" key={field}>
                <Label htmlFor={field}>{label}</Label>
                <Input id={field} type="password" autoComplete="new-password" {...form.register(field)} />
                {form.formState.errors[field] && (
                  <p className="text-sm text-destructive">{form.formState.errors[field]?.message}</p>
                )}
              </div>
            ))}
            <DialogFooter>
              <Button type="submit" disabled={changePassword.isPending}>
                {changePassword.isPending ? authT("loading") : t("savePassword")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
