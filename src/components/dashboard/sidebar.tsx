"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Play, X, Menu,
  LayoutDashboard, Users, Clock, Calendar, FileText, ChevronDown,
  DollarSign, MapPin, Settings, Building2, Upload,
  Briefcase, Bell, FileBarChart, Shield, BookOpen, GitBranch, UserMinus, Map, ScrollText, Zap, Smartphone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDict, type DictKey } from "@/lib/stores/language";
import { useState, useEffect } from "react";

export function Sidebar() {
  const pathname = usePathname();
  const d = useDict();

  const groups: { title: DictKey | null; items: { key: DictKey; href: string; icon: typeof LayoutDashboard }[] }[] = [
    { title: null, items: [
      { key: "dashboard",          href: "/hr/dashboard",       icon: LayoutDashboard },
    ]},
    { title: "navGroupPeople", items: [
      { key: "employees",          href: "/hr/employees",        icon: Users },
      { key: "importEmployees",    href: "/hr/employees/import", icon: Upload },
      { key: "orgChartTitle",      href: "/hr/org-chart",        icon: GitBranch },
      { key: "terminationTitle",   href: "/hr/termination",      icon: UserMinus },
    ]},
    { title: "navGroupTime", items: [
      { key: "attendance",         href: "/hr/attendance",       icon: Clock },
      { key: "shifts",             href: "/hr/shifts",           icon: Clock },
      { key: "flexShiftTitle",     href: "/hr/flex-shift",       icon: Zap },
      { key: "biometricDevices",   href: "/hr/biometric",        icon: Smartphone },
      { key: "trustedDevices",     href: "/hr/devices",          icon: Smartphone },
      { key: "workLocationsTitle", href: "/hr/work-locations",   icon: Map },
      { key: "geofenceTitle",      href: "/hr/geofence",         icon: MapPin },
      { key: "locations",          href: "/hr/locations",        icon: MapPin },
    ]},
    { title: "navGroupLeaves", items: [
      { key: "leaves",             href: "/hr/leaves",           icon: Calendar },
      { key: "leaveRecallTitle",   href: "/hr/leave-recall",     icon: Calendar },
      { key: "requests",           href: "/hr/requests",         icon: FileText },
      { key: "missions",           href: "/hr/missions",         icon: Briefcase },
    ]},
    { title: "navGroupPayroll", items: [
      { key: "payroll",            href: "/hr/payroll",          icon: DollarSign },
      { key: "payrollRuns",        href: "/hr/payroll-runs",     icon: Play },
      { key: "manualEntries",      href: "/hr/manual-entries",   icon: FileText },
    ]},
    { title: "navGroupReports", items: [
      { key: "reports",            href: "/hr/reports",          icon: FileBarChart },
      { key: "dailyReports",       href: "/hr/reminders",        icon: Bell },
      { key: "auditLog",           href: "/hr/audit",            icon: ScrollText },
    ]},
    { title: "navGroupComms", items: [
      { key: "announcements",      href: "/hr/announcements",    icon: Bell },
      { key: "companyRegulations", href: "/hr/regulations",      icon: ScrollText },
    ]},
    { title: "navGroupSetup", items: [
      { key: "company",            href: "/hr/company",          icon: Building2 },
      { key: "branches",           href: "/hr/branches",         icon: MapPin },
      { key: "departments",        href: "/hr/departments",      icon: Building2 },
      { key: "jobTitles",          href: "/hr/job-titles",       icon: Briefcase },
      { key: "policiesTitle",      href: "/hr/policies",         icon: BookOpen },
      { key: "permissionsTitle",   href: "/hr/permissions",      icon: Shield },
      { key: "settings",           href: "/hr/settings",         icon: Settings },
    ]},
  ];

  // أطول رابط بيطابق الصفحة الحالية هو اللي يتعلّم (عشان /hr/employees/import مايعلّمش الموظفين كمان)
  const allHrefs = groups.flatMap((g) => g.items.map((i) => i.href));
  const activeHref = allHrefs
    .filter((h) => pathname === h || pathname?.startsWith(h + "/"))
    .sort((x, y) => y.length - x.length)[0];

  // الأقسام المقفولة بتتحفظ على الجهاز
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => {
    try { setClosed(JSON.parse(localStorage.getItem("hrSidebarClosed") || "[]")); } catch {}
  }, []);
  const toggle = (t: string) => {
    setClosed((prev) => {
      const next = prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t];
      try { localStorage.setItem("hrSidebarClosed", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const [isOpen, setIsOpen] = useState(false);

  // Close sidebar when route changes (mobile)
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Close on ESC key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-3 right-3 z-[60] bg-brand-primary text-white p-2.5 rounded-lg shadow-xl border border-white/20"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          aria-hidden="true"
        />
      )}

      <aside className={cn(
        "w-64 h-screen bg-sidebar text-sidebar-foreground flex flex-col fixed right-0 top-0 z-50 border-l border-sidebar-border pointer-events-auto transition-transform",
        "lg:translate-x-0",
        isOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
      )}>
        {/* Close button for mobile */}
        <button
          onClick={() => setIsOpen(false)}
          className="lg:hidden absolute top-4 left-4 text-sidebar-foreground/70 hover:text-sidebar-foreground"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-6 border-b border-sidebar-border">
        <Image
          src="/brand/icon/icon-white.png"
          alt="MotionHR"
          width={32} height={32}
          style={{ width: "auto", height: "auto" }}
          priority
        />
        <div className="flex flex-col">
          <span className="font-bold text-sm">MotionHR</span>
          <span className="text-[10px] text-sidebar-foreground/60 -mt-0.5">
            Workforce Platform
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-3">
        {groups.map((g) => {
          const hasActive = g.items.some((i) => i.href === activeHref);
          const isClosed = !!g.title && closed.includes(g.title) && !hasActive;
          return (
            <div key={g.title ?? "main"}>
              {g.title && (
                <button
                  type="button"
                  onClick={() => toggle(g.title as string)}
                  className="w-full flex items-center justify-between px-3 pb-1 text-[11px] font-semibold text-sidebar-foreground/50 hover:text-sidebar-foreground/80 select-none"
                >
                  <span>{d[g.title]}</span>
                  <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", isClosed && "rotate-90")} />
                </button>
              )}
              {!isClosed && (
                <div className="space-y-0.5">
                  {g.items.map((item) => {
                    const isActive = item.href === activeHref;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer select-none",
                          isActive
                            ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                        )}
                      >
                        <item.icon className="w-4 h-4 flex-shrink-0" />
                        <span>{d[item.key]}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="text-[10px] text-sidebar-foreground/50 text-center leading-tight">
          <div className="font-semibold">© MotionHR</div>
        </div>
      </div>
    </aside>
    </>
  );
}


