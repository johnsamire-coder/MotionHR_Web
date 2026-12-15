"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "@/lib/i18n/toast";
import {
  ArrowLeft, Edit, User, Briefcase, DollarSign, FileText,
  Loader2, Save, X, Clock, Calendar, FolderOpen, Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useLangStore } from "@/lib/stores/language";
import { STORAGE_KEYS } from "@/lib/constants/config";
import EmployeeDocuments from "@/components/employees/employee-documents";

interface EmployeeData {
  id: number;
  employee_code: string;
  first_name_ar: string;
  middle_name_ar?: string;
  last_name_ar: string;
  first_name_en?: string;
  last_name_en?: string;
  full_name_ar?: string;
  full_name?: string;
  national_id: string;
  birth_date: string;
  gender: string;
  marital_status: string;
  religion?: string;
  nationality?: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  city?: string;
  hire_date: string;
  branch_id?: number;
  branch?: string;
  branch_name_en?: string;
  department_id?: number;
  department?: string;
  department_name_en?: string;
  job_title_id?: number;
  job_title?: string;
  shift_name?: string;
  shift_timing?: string;
  shift_id?: number;
  job_title_name_en?: string;
  direct_manager_id?: number | null;
  direct_manager_name?: string;
  worker_type: string;
  track_attendance?: boolean;
  weekly_off_days?: number[];
  weekly_off_label?: string;
  weekly_off_since?: string | null;
  contract_type: string;
  contract_start_date?: string;
  contract_end_date?: string;
  contract_duration_months?: number | null;
  basic_salary?: number;
  currency?: string;
  salary_payment_method?: string;
  bank_name?: string;
  bank_account?: string;
  iban?: string;
  instapay_phone?: string;
  wallet_phone?: string;
  wallet_provider?: string;
  has_insurance?: boolean;
  insurance_number?: string;
  insurance_base_salary?: number | string | null;
  insurance_date?: string;
  status?: string;
  country?: string;
  language?: string;
  emergency_contact_name?: string;
  emergency_contact_relation?: string;
  emergency_contact_phone?: string;
}

interface Lookup {
  id: number;
  name_ar?: string;
  name_en?: string;
  name?: string;
  title?: string;
  title_ar?: string;
  title_en?: string;
}

interface Document {
  id: number;
  document_type: string;
  document_type_code: string;
  title: string;
  file_url?: string;
  issue_date?: string;
  expiry_date?: string;
  is_expired: boolean;
  expires_soon: boolean;
  notes?: string;
}
interface Movement {
  id: number;
  type: string;
  type_code: string;
  date: string;
  notes: string;
}
interface Summary {
  month: string;
  attendance: {
    total_days: number; present: number; late: number;
    absent: number; on_leave: number; early_leave: number;
    total_late_minutes: number; total_overtime_hours: number; total_work_hours: number;
  };
  leave_balances: { leave_type: string; total: number; used: number; remaining: number }[];
  requests: { pending: number; approved: number; rejected: number; total: number };
  leaves: { pending: number; approved: number; rejected: number; total: number };
}
interface Manager {
  id: number;
  full_name?: string;
  name?: string;
  employee_code?: string;
}

function Field({
  label,
  value,
  dir,
}: {
  label: string;
  value?: string | number | null;
  dir?: "ltr" | "rtl";
}) {
  const display = value !== null && value !== undefined && value !== "" ? String(value) : "—";
  return (
    <div className="space-y-1 text-start">
      <p className="text-xs text-muted-foreground text-start">{label}</p>
      <p className="text-sm font-medium text-start break-words" dir={dir || "auto"}>{display}</p>
    </div>
  );
}

function FField({
  label, value, onChange, type = "text", placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
      <Input
        type={type}
        dir={type === "tel" ? "ltr" : undefined}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 text-sm"
      />
    </div>
  );
}

function FSel({
  label, value, onChange, children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full border border-border rounded-md px-3 py-2 text-sm bg-background h-9"
      >
        {children}
      </select>
    </div>
  );
}

const paymentMethodLabel = (value?: string, ar = true) => {
  const v = ((value || "").trim().toLowerCase() || "cash");
  const map: Record<string, string> = ar
    ? { cash: "كاش", bank: "بنك", instapay: "انستاباي", wallet: "محفظة" }
    : { cash: "Cash", bank: "Bank", instapay: "InstaPay", wallet: "Wallet" };
  return map[v] || (ar ? "كاش" : "Cash");
};

const workerTypeLabel = (value?: string, ar = true) => {
  const v = (value || "").trim().toLowerCase();
  const map: Record<string, string> = ar
    ? { office: "مكتبي", field_free: "ميداني حر", field_assigned: "ميداني محدد" }
    : { office: "Office", field_free: "Field Free", field_assigned: "Field Assigned" };
  return map[v] || value || "—";
};

const contractTypeLabel = (value?: string, ar = true) => {
  const v = (value || "").trim().toLowerCase();
  const map: Record<string, string> = ar
    ? { permanent: "دائم", temporary: "مؤقت", training: "تدريب", freelance: "عمل حر", part_time: "دوام جزئي" }
    : { permanent: "Permanent", temporary: "Temporary", training: "Training", freelance: "Freelance", part_time: "Part Time" };
  return map[v] || value || "—";
};

const genderLabel = (value?: string, ar = true) => {
  const v = (value || "").trim().toLowerCase();
  if (v === "male") return ar ? "ذكر" : "Male";
  if (v === "female") return ar ? "أنثى" : "Female";
  return value || "—";
};

const maritalLabel = (value?: string, ar = true) => {
  const v = ((value || "").trim().toLowerCase() || "single");
  const map: Record<string, string> = ar
    ? { single: "أعزب", married: "متزوج", divorced: "مطلق", widowed: "أرمل" }
    : { single: "Single", married: "Married", divorced: "Divorced", widowed: "Widowed" };
  return map[v] || value || "—";
};

const extractArray = (payload: any, keys: string[]) => {
  if (Array.isArray(payload)) return payload;
  for (const k of keys) {
    if (Array.isArray(payload?.[k])) return payload[k];
  }
  return [];
};

// أيام الأسبوع بأرقام الباك إند (date.weekday: 0=الاثنين .. 6=الأحد)، مرتبة من السبت
const WEEK_DAYS = [
  { n: 5, ar: "السبت", en: "Sat" },
  { n: 6, ar: "الأحد", en: "Sun" },
  { n: 0, ar: "الاثنين", en: "Mon" },
  { n: 1, ar: "الثلاثاء", en: "Tue" },
  { n: 2, ar: "الأربعاء", en: "Wed" },
  { n: 3, ar: "الخميس", en: "Thu" },
  { n: 4, ar: "الجمعة", en: "Fri" },
];

export default function EmployeeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const lang = useLangStore((s) => s.lang);
  const ar = lang === "ar";

  const [employee, setEmployee] = useState<EmployeeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"personal" | "job" | "salary" | "contract" | "documents" | "movements" | "summary" | "credentials" | "attendance" | "leaves" | "requests" | "folder">("personal");
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [leavesData, setLeavesData] = useState<any[]>([]);
  const [requestsData, setRequestsData] = useState<any[]>([]);
  const [tabDataLoading, setTabDataLoading] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const [departments, setDepartments] = useState<Lookup[]>([]);
  const [branches, setBranches] = useState<Lookup[]>([]);
  const [jobTitles, setJobTitles] = useState<Lookup[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loadingTab, setLoadingTab] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showTerminateDialog, setShowTerminateDialog] = useState(false);
  const [terminateForm, setTerminateForm] = useState({ type: 'terminated', date: '', reason: '' });

  const loadTab = async (tab: string) => {
    if (!employee) return;
    const empId = employee.id;
    setLoadingTab(true);
    try {
      if (tab === "documents") {
        const res = await fetch(`/api/hr/employees/${empId}/documents`, { headers: { Authorization: authH } });
        const data = await res.json();
        setDocuments(data.documents || []);
      } else if (tab === "movements") {
        const res = await fetch(`/api/hr/employees/${empId}/movements`, { headers: { Authorization: authH } });
        const data = await res.json();
        setMovements(data.movements || []);
      } else if (tab === "summary") {
        const res = await fetch(`/api/hr/employees/${empId}/summary`, { headers: { Authorization: authH } });
        const data = await res.json();
        setSummary(data);
      }
    } catch {
      // silent
    } finally {
      setLoadingTab(false);
    }
  };

  const token = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEYS.token) : null;
  const authH = token?.startsWith("Token") ? token : `Token ${token}`;

  const pick = (obj: any, keys: string[]) => {
    for (const k of keys) {
      if (typeof obj?.[k] === "string" && obj[k].trim()) return obj[k];
    }
    return "";
  };

  const dLabel = (item: Lookup) =>
    ar ? pick(item, ["name", "name_ar", "name_en"]) : pick(item, ["name_en", "name", "name_ar"]);

  const jLabel = (item: Lookup) =>
    ar ? pick(item, ["title", "name", "title_ar", "name_ar", "title_en", "name_en"]) : pick(item, ["title_en", "name_en", "title", "name"]);

  const mLabel = (m: Manager) => m.full_name || m.name || `#${m.id}`;

  const fillForm = (emp: EmployeeData) => {
    setForm({
      first_name_ar: emp.first_name_ar || "",
      middle_name_ar: emp.middle_name_ar || "",
      last_name_ar: emp.last_name_ar || "",
      first_name_en: emp.first_name_en || "",
      last_name_en: emp.last_name_en || "",
      phone: emp.phone || "",
      phone2: emp.phone2 || "",
      email: emp.email || "",
      address: emp.address || "",
      city: emp.city || "",
      national_id: emp.national_id || "",
      birth_date: emp.birth_date || "",
      gender: emp.gender || "male",
      marital_status: emp.marital_status || "single",
      hire_date: emp.hire_date || "",
      employee_code: emp.employee_code || "",
      branch_id: String(emp.branch_id || ""),
      department_id: String(emp.department_id || ""),
      job_title_id: String(emp.job_title_id || ""),
      direct_manager_id: String(emp.direct_manager_id || ""),
      worker_type: emp.worker_type || "office",
      track_attendance: emp.track_attendance ? "true" : "false",
      weekly_off_days: (emp.weekly_off_days || []).join(","),
      weekly_off_since: emp.weekly_off_since || "",
      contract_type: emp.contract_type || "permanent",
      contract_end_date: emp.contract_end_date || "",
      basic_salary: String(emp.basic_salary ?? ""),
      currency: emp.currency || "EGP",
      salary_payment_method: emp.salary_payment_method || "cash",
      bank_name: emp.bank_name || "",
      bank_account: emp.bank_account || "",
      iban: emp.iban || "",
      instapay_phone: emp.instapay_phone || "",
      wallet_phone: emp.wallet_phone || "",
      wallet_provider: emp.wallet_provider || "",
      has_insurance: emp.has_insurance ? "true" : "false",
      insurance_number: emp.insurance_number || "",
      insurance_base_salary: emp.insurance_base_salary != null ? String(emp.insurance_base_salary) : "",
      country: emp.country || "EG",
      language: emp.language || "ar",
    });
  };

  const loadEmployee = async () => {
    const res = await fetch(`/api/employees/${params.id}`, {
      headers: { Authorization: authH },
      cache: "no-store",
    });
    const data = await res.json();
    const emp: EmployeeData = data.employee || data;
    setEmployee(emp);
    fillForm(emp);
    return emp;
  };

  useEffect(() => {
    if (!token || !params.id) return;

    Promise.all([
      loadEmployee(),
      fetch("/api/departments", { headers: { Authorization: authH } }).then(r => r.json()),
      fetch("/api/branches", { headers: { Authorization: authH } }).then(r => r.json()),
      fetch("/api/job-titles", { headers: { Authorization: authH } }).then(r => r.json()),
      fetch(`/api/employees/managers?exclude_employee_id=${params.id}`, { headers: { Authorization: authH } }).then(r => r.json()),
    ])
      .then(([, d, b, j, m]) => {
        setDepartments(extractArray(d, ["departments", "results", "data"]));
        setBranches(extractArray(b, ["branches", "results", "data"]));
        setJobTitles(extractArray(j, ["job_titles", "jobTitles", "results", "data"]));
        setManagers(extractArray(m, ["results", "data"]));
      })
      .catch(() => toast.error(ar ? "فشل تحميل بيانات الموظف" : "Failed to load employee"))
      .finally(() => setLoading(false));
  }, [params.id]);

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: any = {
        ...form,
        branch_id: form.branch_id ? Number(form.branch_id) : null,
        department_id: form.department_id ? Number(form.department_id) : null,
        job_title_id: form.job_title_id ? Number(form.job_title_id) : null,
        direct_manager_id: form.direct_manager_id ? Number(form.direct_manager_id) : null,
        basic_salary: form.basic_salary ? Number(form.basic_salary) : 0,
        insurance_base_salary: form.insurance_base_salary ? Number(form.insurance_base_salary) : null,
        has_insurance: form.has_insurance === "true",
        track_attendance: form.track_attendance === "true",
        weekly_off_days: (form.weekly_off_days || "").split(",").filter(Boolean).map(Number),
        weekly_off_since: form.weekly_off_since || null,
      };

      const res = await fetch(`/api/employees/${params.id}`, {
        method: "PUT",
        headers: { Authorization: authH, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || data.success === false) {
        toast.error(data.error || data.message || JSON.stringify(data));
        return;
      }

      await loadEmployee();
      setEditMode(false);
      toast.success(ar ? "تم حفظ التعديلات بنجاح" : "Saved successfully");
    } catch {
      toast.error(ar ? "خطأ في الشبكة" : "Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(ar ? 'تاكيد حذف الموظف نهائيا؟ لا يمكن التراجع!' : 'Confirm permanent delete? Cannot be undone!')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/hr/employees/${params.id}`, {
        method: 'DELETE',
        headers: { Authorization: authH, 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        toast.success(ar ? 'تم حذف الموظف' : 'Employee deleted');
        router.push('/hr/employees');
        return;
      }
      const d = await res.json().catch(() => ({}));
      toast.error(d.error || d.message || (ar ? 'فشل الحذف' : 'Delete failed'));
    } catch { toast.error(ar ? 'خطأ في الشبكة' : 'Network error'); }
    finally { setActionLoading(false); }
  };

  const handleToggleStatus = async (newStatus: string) => {
    const labels: Record<string, string> = { active: ar ? 'نشط' : 'Active', suspended: ar ? 'موقوف' : 'Suspended' };
    if (!confirm(ar ? `تغيير الحالة الى ${labels[newStatus]}؟` : `Change status to ${labels[newStatus]}?`)) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/hr/employees/${params.id}/toggle-status`, {
        method: 'POST',
        headers: { Authorization: authH, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const d = await res.json();
      if (res.ok && d.success) {
        toast.success(ar ? 'تم تغيير الحالة بنجاح' : 'Status updated successfully');
        await loadEmployee();
      } else {
        toast.error(d.error || d.message || (ar ? 'فشل تغيير الحالة' : 'Failed'));
      }
    } catch { toast.error(ar ? 'خطأ في الشبكة' : 'Network error'); }
    finally { setActionLoading(false); }
  };

  const handleResetPassword = async () => {
    if (!confirm(ar ? 'اعادة تعيين كلمة المرور؟ ستصبح 12345678' : 'Reset password to 12345678?')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/hr/employees/${params.id}/reset-password`, {
        method: 'POST',
        headers: { Authorization: authH, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const d = await res.json();
      if (res.ok) {
        toast.success(ar ? 'تم اعادة تعيين كلمة المرور بنجاح - كلمة المرور: 12345678' : 'Password reset to 12345678');
      } else {
        toast.error(d.error || d.message || (ar ? 'فشل اعادة التعيين' : 'Reset failed'));
      }
    } catch { toast.error(ar ? 'خطأ في الشبكة' : 'Network error'); }
    finally { setActionLoading(false); }
  };

  const handleTerminate = async () => {
    if (!terminateForm.date) { toast.error(ar ? 'حدد تاريخ انهاء الخدمة' : 'Select termination date'); return; }
    if (!terminateForm.reason.trim()) { toast.error(ar ? 'اكتب سبب انهاء الخدمة' : 'Enter termination reason'); return; }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/hr/employees/${params.id}/offboard`, {
        method: 'POST',
        headers: { Authorization: authH, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          termination_type: terminateForm.type,
          termination_date: terminateForm.date,
          termination_reason: terminateForm.reason,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        toast.success(ar ? 'تم انهاء خدمة الموظف' : 'Employee offboarded');
        setShowTerminateDialog(false);
        await loadEmployee();
      } else {
        toast.error(d.error || d.message || (ar ? 'فشل انهاء الخدمة' : 'Offboard failed'));
      }
    } catch { toast.error(ar ? 'خطأ في الشبكة' : 'Network error'); }
    finally { setActionLoading(false); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <h2 className="text-xl font-semibold mb-2">{ar ? "الموظف غير موجود" : "Employee not found"}</h2>
        <Button variant="outline" onClick={() => router.push("/hr/employees")} className="mt-4 gap-2">
          <ArrowLeft className="w-4 h-4" />
          {ar ? "رجوع للقائمة" : "Back to list"}
        </Button>
      </div>
    );
  }

  const displayName =
    employee.full_name_ar ||
    employee.full_name ||
    `${employee.first_name_ar || ""} ${employee.last_name_ar || ""}`.trim();

  const tabs = [
    { key: "personal" as const, label: ar ? "بيانات شخصية" : "Personal", icon: User },
    { key: "job" as const, label: ar ? "بيانات وظيفية" : "Job", icon: Briefcase },
    { key: "salary" as const, label: ar ? "الراتب" : "Salary", icon: DollarSign },
    { key: "contract" as const, label: ar ? "العقد" : "Contract", icon: FileText },
    { key: "attendance" as const, label: ar ? "الحضور" : "Attendance", icon: Clock },
    { key: "leaves" as const, label: ar ? "الإجازات" : "Leaves", icon: Calendar },
    { key: "requests" as const, label: ar ? "الطلبات" : "Requests", icon: Inbox },
    { key: "folder" as const, label: ar ? "ملف الموظف" : "Folder", icon: FolderOpen },
    { key: "credentials" as const, label: ar ? "بيانات الدخول" : "Credentials", icon: User },
  ];

  const loadTabData = async (tab: string) => {
    if (!employee) return;
    if ((tab === "attendance" && attendanceData.length > 0) ||
        (tab === "leaves" && leavesData.length > 0) ||
        (tab === "requests" && requestsData.length > 0) ||
        tab === "folder") return;

    setTabDataLoading(true);
    try {
      if (tab === "attendance") {
        const today = new Date();
        const dates: string[] = [];
        for (let i = 0; i < 30; i++) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          dates.push(d.toISOString().split("T")[0]);
        }
        const promises = dates.map(d =>
          fetch(`/api/attendance/daily?date=${d}`, { headers: { Authorization: authH } })
            .then(r => r.json())
            .then(data => {
              const emp = (data?.employees || []).find((e: any) => e.employee_id === employee.id);
              return emp ? { ...emp, date: d } : null;
            })
            .catch(() => null)
        );
        const results = await Promise.all(promises);
        setAttendanceData(results.filter(Boolean));
      } else if (tab === "leaves") {
        const res = await fetch(`/api/hr/employees/${employee.id}/summary`, { headers: { Authorization: authH } });
        const data = await res.json();
        setLeavesData(Array.isArray(data?.leaves_list) ? data.leaves_list : []);
      } else if (tab === "requests") {
        const res = await fetch(`/api/hr/employees/${employee.id}/summary`, { headers: { Authorization: authH } });
        const data = await res.json();
        setRequestsData(Array.isArray(data?.requests_list) ? data.requests_list : []);
      }
    } catch {} finally { setTabDataLoading(false); }
  };

  const showBank = form.salary_payment_method === "bank";
  const showInstapay = form.salary_payment_method === "instapay";
  const showWallet = form.salary_payment_method === "wallet";
  const showContractEnd = form.contract_type === "temporary" || form.contract_type === "training";
  const showInsurance = form.has_insurance === "true";

  return (
    <div className="space-y-6 max-w-5xl mx-auto" dir={ar ? "rtl" : "ltr"}>
      <Button variant="ghost" onClick={() => router.push("/hr/employees")} className="gap-2 -ml-2">
        <ArrowLeft className="w-4 h-4" />
        {ar ? "رجوع للموظفين" : "Back to Employees"}
      </Button>

      <Card className="border-0 overflow-hidden">
        <div className="gradient-brand p-6 text-white">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="w-20 h-20 border-4 border-white/20">
                <AvatarFallback className="bg-white/10 text-white text-2xl font-bold">
                  {displayName?.[0] || "?"}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold text-white mb-1">{displayName}</h1>
                <p className="text-white/80 text-sm">{employee.job_title || "—"}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <Badge className="bg-white/20 text-white border-0">{employee.employee_code}</Badge>
                  {employee.status && (
                    <Badge className="bg-emerald-500/30 text-white border-0">{employee.status}</Badge>
                  )}
                  {employee.shift_name && (
                    <Badge className="bg-amber-400/30 text-amber-100 border border-amber-300/40 gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{employee.shift_name}</span>
                      {employee.shift_timing && <span className="opacity-80" dir="ltr">({employee.shift_timing})</span>}
                    </Badge>
                  )}
                  {employee.weekly_off_label && (
                    <Badge className="bg-sky-400/30 text-sky-100 border border-sky-300/40">
                      {ar ? `الإجازة: ${employee.weekly_off_label}` : `Day off: ${employee.weekly_off_label}`}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              {editMode ? (
                <>
                  <Button onClick={handleSave} disabled={saving} className="bg-white/20 border-white/30 text-white hover:bg-white/30 gap-2">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {ar ? "حفظ" : "Save"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (employee) fillForm(employee);
                      setEditMode(false);
                    }}
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20 gap-2"
                  >
                    <X className="w-4 h-4" />
                    {ar ? "إلغاء" : "Cancel"}
                  </Button>
                </>
              ) : (
                <div className="flex gap-2 flex-wrap">
                  <Button variant="outline" onClick={() => setEditMode(true)} className="bg-white/10 border-white/20 text-white hover:bg-white/20 gap-2">
                    <Edit className="w-4 h-4" />
                    {ar ? "تعديل" : "Edit"}
                  </Button>

                  {/* كل اللي اتغير في الموظف ده: قبل وبعد وبالتاريخ واليوزر */}
                  <Button variant="outline" onClick={() => router.push(`/hr/audit?employee=${params.id}`)} className="bg-white/10 border-white/20 text-white hover:bg-white/20 gap-2">
                    {ar ? "سجل التعديلات" : "Change log"}
                  </Button>

                  <Button variant="outline" onClick={handleResetPassword} disabled={actionLoading}
                    className="bg-yellow-500/20 border-yellow-300/30 text-white hover:bg-yellow-500/30 gap-2 text-xs">
                    {ar ? "اعادة كلمة المرور" : "Reset Password"}
                  </Button>

                  {employee.status === 'active' && (
                    <Button variant="outline" onClick={() => handleToggleStatus('suspended')} disabled={actionLoading}
                      className="bg-orange-500/20 border-orange-300/30 text-white hover:bg-orange-500/30 gap-2 text-xs">
                      {ar ? "ايقاف" : "Suspend"}
                    </Button>
                  )}
                  {employee.status === 'suspended' && (
                    <Button variant="outline" onClick={() => handleToggleStatus('active')} disabled={actionLoading}
                      className="bg-green-500/20 border-green-300/30 text-white hover:bg-green-500/30 gap-2 text-xs">
                      {ar ? "تفعيل" : "Activate"}
                    </Button>
                  )}

                  {!['terminated','resigned','retired'].includes(employee.status || '') && (
                    <Button variant="outline" onClick={() => setShowTerminateDialog(true)} disabled={actionLoading}
                      className="bg-red-500/20 border-red-300/30 text-white hover:bg-red-500/30 gap-2 text-xs">
                      {ar ? "انهاء الخدمة" : "Terminate"}
                    </Button>
                  )}

                  <Button variant="outline" onClick={handleDelete} disabled={actionLoading}
                    className="bg-red-700/30 border-red-400/30 text-white hover:bg-red-700/40 gap-2 text-xs">
                    {ar ? "حذف نهائي" : "Delete"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="border-b border-border bg-muted/30">
          <div className="flex gap-1 px-4">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => { setActiveTab(tab.key as any); loadTab(tab.key); loadTabData(tab.key); }}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${
                  activeTab === tab.key
                    ? "border-brand-primary text-brand-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <CardContent className="p-6">
          {activeTab === "personal" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">{ar ? "البيانات الشخصية" : "Personal Info"}</h3>

              {editMode ? (
                <div className="grid grid-cols-2 gap-4">
                  <FField label={ar ? "الاسم الأول (عربي) *" : "First Name (AR) *"} value={form.first_name_ar} onChange={v => set("first_name_ar", v)} />
                  <FField label={ar ? "الاسم الأوسط (عربي)" : "Middle Name (AR)"} value={form.middle_name_ar} onChange={v => set("middle_name_ar", v)} />
                  <FField label={ar ? "اسم العائلة (عربي) *" : "Last Name (AR) *"} value={form.last_name_ar} onChange={v => set("last_name_ar", v)} />
                  <FField label={ar ? "الاسم الأول (إنجليزي) *" : "First Name (EN) *"} value={form.first_name_en} onChange={v => set("first_name_en", v)} />
                  <FField label={ar ? "اسم العائلة (إنجليزي) *" : "Last Name (EN) *"} value={form.last_name_en} onChange={v => set("last_name_en", v)} />
                  <FField label={ar ? "الرقم القومي *" : "National ID *"} value={form.national_id} onChange={v => set("national_id", v)} />
                  <FField label={ar ? "تاريخ الميلاد *" : "Birth Date *"} value={form.birth_date} onChange={v => set("birth_date", v)} type="date" />
                  <FSel label={ar ? "الجنس" : "Gender"} value={form.gender} onChange={v => set("gender", v)}>
                    <option value="male">{ar ? "ذكر" : "Male"}</option>
                    <option value="female">{ar ? "أنثى" : "Female"}</option>
                  </FSel>
                  <FSel label={ar ? "الحالة الاجتماعية" : "Marital Status"} value={form.marital_status} onChange={v => set("marital_status", v)}>
                    <option value="single">{ar ? "أعزب" : "Single"}</option>
                    <option value="married">{ar ? "متزوج" : "Married"}</option>
                    <option value="divorced">{ar ? "مطلق" : "Divorced"}</option>
                    <option value="widowed">{ar ? "أرمل" : "Widowed"}</option>
                  </FSel>
                  <FField label={ar ? "رقم الموبايل *" : "Phone *"} value={form.phone} onChange={v => set("phone", v)} type="tel" />
                  <FField label={ar ? "رقم موبايل 2" : "Phone 2"} value={form.phone2} onChange={v => set("phone2", v)} type="tel" />
                  <FField label={ar ? "البريد الإلكتروني" : "Email"} value={form.email} onChange={v => set("email", v)} type="email" />
                  <FField label={ar ? "العنوان" : "Address"} value={form.address} onChange={v => set("address", v)} />
                  <FField label={ar ? "المدينة" : "City"} value={form.city} onChange={v => set("city", v)} />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2"><Field label={ar ? "الاسم بالعربي" : "Name (AR)"} value={displayName} /></div>
                  <div className="col-span-2"><Field label={ar ? "الاسم بالإنجليزي" : "Name (EN)"} value={`${employee.first_name_en || ""} ${employee.last_name_en || ""}`.trim()} dir="ltr" /></div>
                  <Field label={ar ? "الرقم القومي" : "National ID"} value={employee.national_id} dir="ltr" />
                  <Field label={ar ? "تاريخ الميلاد" : "Birth Date"} value={employee.birth_date} />
                  <Field label={ar ? "الجنس" : "Gender"} value={genderLabel(employee.gender, ar)} />
                  <Field label={ar ? "الحالة الاجتماعية" : "Marital Status"} value={maritalLabel(employee.marital_status, ar)} />
                  <Field label={ar ? "رقم الموبايل" : "Phone"} value={employee.phone} dir="ltr" />
                  <Field label={ar ? "رقم موبايل 2" : "Phone 2"} value={employee.phone2} dir="ltr" />
                  <Field label={ar ? "البريد الإلكتروني" : "Email"} value={employee.email} dir="ltr" />
                  <Field label={ar ? "العنوان" : "Address"} value={employee.address} />
                  <Field label={ar ? "المدينة" : "City"} value={employee.city} />
                </div>
              )}
            </div>
          )}

          {activeTab === "job" && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">{ar ? "البيانات الوظيفية" : "Job Info"}</h3>

              {editMode ? (
                <div className="grid grid-cols-2 gap-4">
                  <FField label={ar ? "كود الموظف" : "Employee Code"} value={form.employee_code} onChange={v => set("employee_code", v)} />
                  <FField label={ar ? "تاريخ التعيين *" : "Hire Date *"} value={form.hire_date} onChange={v => set("hire_date", v)} type="date" />
                  <FSel label={ar ? "الفرع" : "Branch"} value={form.branch_id} onChange={v => set("branch_id", v)}>
                    <option value="">{ar ? "اختر..." : "Select..."}</option>
                    {branches.map(b => <option key={b.id} value={b.id}>{dLabel(b)}</option>)}
                  </FSel>
                  <FSel label={ar ? "القسم" : "Department"} value={form.department_id} onChange={v => set("department_id", v)}>
                    <option value="">{ar ? "اختر..." : "Select..."}</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{dLabel(d)}</option>)}
                  </FSel>
                  <FSel label={ar ? "المسمى الوظيفي" : "Job Title"} value={form.job_title_id} onChange={v => set("job_title_id", v)}>
                    <option value="">{ar ? "اختر..." : "Select..."}</option>
                    {jobTitles.map(j => <option key={j.id} value={j.id}>{jLabel(j)}</option>)}
                  </FSel>
                  <FSel label={ar ? "المدير المباشر" : "Direct Manager"} value={form.direct_manager_id} onChange={v => set("direct_manager_id", v)}>
                    <option value="">{ar ? "بدون مدير" : "No Manager"}</option>
                    {managers.map(m => <option key={m.id} value={m.id}>{mLabel(m)}</option>)}
                  </FSel>
                  <FSel label={ar ? "نوع الموظف" : "Worker Type"} value={form.worker_type} onChange={v => set("worker_type", v)}>
                    <option value="office">{ar ? "مكتبي" : "Office"}</option>
                    <option value="field_free">{ar ? "ميداني حر" : "Field Free"}</option>
                    <option value="field_assigned">{ar ? "ميداني محدد" : "Field Assigned"}</option>
                  </FSel>
                  <FSel label={ar ? "الحضور والانصراف (للمديرين والـ HR)" : "Attendance tracking (managers & HR)"} value={form.track_attendance} onChange={v => set("track_attendance", v)}>
                    <option value="false">{ar ? "معفي من الحضور والانصراف" : "Exempt from attendance"}</option>
                    <option value="true">{ar ? "يتحسب له حضور وانصراف زي أي موظف" : "Tracked like any employee"}</option>
                  </FSel>
                  <div className="col-span-2 space-y-2">
                    <label className="text-sm font-medium">{ar ? "يوم الإجازة الأسبوعية" : "Weekly Day Off"}</label>
                    <div className="flex flex-wrap gap-2">
                      {WEEK_DAYS.map(d => {
                        const sel = (form.weekly_off_days || "").split(",").filter(Boolean).map(Number);
                        const on = sel.includes(d.n);
                        return (
                          <button
                            key={d.n}
                            type="button"
                            onClick={() => set("weekly_off_days", (on ? sel.filter(x => x !== d.n) : [...sel, d.n]).sort((a, b) => a - b).join(","))}
                            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${on ? "bg-amber-500 text-white border-amber-500" : "bg-transparent border-border text-muted-foreground hover:bg-muted"}`}
                          >
                            {ar ? d.ar : d.en}
                          </button>
                        );
                      })}
                    </div>
                    {(form.weekly_off_days || "") !== "" && (
                      <div className="max-w-xs">
                        <FField
                          label={ar ? "من تاريخ" : "From date"}
                          value={form.weekly_off_since}
                          onChange={v => set("weekly_off_since", v)}
                          type="date"
                        />
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {ar
                        ? "لو اخترت يوم، هو اللي يتحسب إجازة الموظف بدل أيام الشيفت من التاريخ ده (لو سيبت التاريخ فاضي: من النهارده). سيب الأيام فاضية عشان يمشي على أيام الشيفت."
                        : "If set, these days replace the shift's days off from this date (empty date: from today). Leave the days empty to follow the shift."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  <Field label={ar ? "كود الموظف" : "Employee Code"} value={employee.employee_code} />
                  <Field label={ar ? "تاريخ التعيين" : "Hire Date"} value={employee.hire_date} />
                  <Field label={ar ? "الفرع" : "Branch"} value={employee.branch} />
                  <Field label={ar ? "القسم" : "Department"} value={employee.department} />
                  <Field label={ar ? "المسمى الوظيفي" : "Job Title"} value={employee.job_title} />
                  <Field label={ar ? "المدير المباشر" : "Direct Manager"} value={employee.direct_manager_name} />
                  <Field label={ar ? "نوع الموظف" : "Worker Type"} value={workerTypeLabel(employee.worker_type, ar)} />
                  <Field label={ar ? "الحالة" : "Status"} value={employee.status} />
                  {employee.track_attendance && (
                    <Field label={ar ? "الحضور والانصراف (للمديرين والـ HR)" : "Attendance tracking (managers & HR)"}
                      value={ar ? "يتحسب له حضور وانصراف زي أي موظف" : "Tracked like any employee"} />
                  )}
                  <Field
                    label={ar ? "يوم الإجازة الأسبوعية" : "Weekly Day Off"}
                    value={employee.weekly_off_label || (ar ? "حسب الشيفت" : "Per shift")}
                  />
                  <Field
                    label={ar ? "الشيفت ومواعيد العمل" : "Work Shift & Hours"}
                    value={employee.shift_name ? `${employee.shift_name} ${employee.shift_timing ? '(' + employee.shift_timing + ')' : ''}` : (ar ? "غير معين" : "Unassigned")}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === "salary" && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">{ar ? "بيانات الراتب" : "Salary Info"}</h3>

              {editMode ? (
                <div className="grid grid-cols-2 gap-4">
                  <FField label={ar ? "الراتب الأساسي" : "Basic Salary"} value={form.basic_salary} onChange={v => set("basic_salary", v)} type="number" />
                  <FSel label={ar ? "طريقة القبض" : "Payment Method"} value={form.salary_payment_method} onChange={v => set("salary_payment_method", v)}>
                    <option value="cash">{ar ? "كاش" : "Cash"}</option>
                    <option value="bank">{ar ? "بنك" : "Bank"}</option>
                    <option value="instapay">{ar ? "انستاباي" : "InstaPay"}</option>
                    <option value="wallet">{ar ? "محفظة" : "Wallet"}</option>
                  </FSel>

                  {showBank && <>
                    <FField label={ar ? "اسم البنك" : "Bank Name"} value={form.bank_name} onChange={v => set("bank_name", v)} />
                    <FField label={ar ? "رقم الحساب" : "Account Number"} value={form.bank_account} onChange={v => set("bank_account", v)} />
                    <FField label="IBAN" value={form.iban} onChange={v => set("iban", v)} />
                  </>}

                  {showInstapay && (
                    <FField label={ar ? "رقم انستاباي" : "InstaPay Phone"} value={form.instapay_phone} onChange={v => set("instapay_phone", v)} type="tel" />
                  )}

                  {showWallet && <>
                    <FField label={ar ? "رقم المحفظة" : "Wallet Phone"} value={form.wallet_phone} onChange={v => set("wallet_phone", v)} type="tel" />
                    <FField label={ar ? "مزود المحفظة" : "Wallet Provider"} value={form.wallet_provider} onChange={v => set("wallet_provider", v)} />
                  </>}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  <Field label={ar ? "الراتب الأساسي" : "Basic Salary"} value={employee.basic_salary} />
                  <Field label={ar ? "طريقة القبض" : "Payment Method"} value={paymentMethodLabel(employee.salary_payment_method, ar)} />
                  <Field label={ar ? "اسم البنك" : "Bank Name"} value={employee.bank_name} />
                  <Field label={ar ? "رقم الحساب" : "Account Number"} value={employee.bank_account} dir="ltr" />
                  <Field label="IBAN" value={employee.iban} dir="ltr" />
                  <Field label={ar ? "رقم انستاباي" : "InstaPay Phone"} value={employee.instapay_phone} dir="ltr" />
                  <Field label={ar ? "رقم المحفظة" : "Wallet Phone"} value={employee.wallet_phone} dir="ltr" />
                  <Field label={ar ? "مزود المحفظة" : "Wallet Provider"} value={employee.wallet_provider} />
                </div>
              )}
            </div>
          )}

          {activeTab === "documents" && (
            <div className="space-y-3">
              {loadingTab ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : documents.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{ar ? "لا توجد مستندات" : "No documents"}</p>
              ) : documents.map((d) => (
                <Card key={d.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm">{d.document_type}</p>
                        <p className="text-xs text-muted-foreground">{d.title}</p>
                        {d.issue_date && <p className="text-xs mt-1">{ar ? "إصدار:" : "Issued:"} {d.issue_date}</p>}
                        {d.expiry_date && <p className="text-xs">{ar ? "انتهاء:" : "Expiry:"} {d.expiry_date}</p>}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {d.is_expired && <Badge variant="destructive" className="text-[10px]">{ar ? "منتهي" : "Expired"}</Badge>}
                        {d.expires_soon && !d.is_expired && <Badge className="text-[10px] bg-amber-100 text-amber-700">{ar ? "ينتهي قريباً" : "Expiring Soon"}</Badge>}
                        {d.file_url && (
                          <a href={d.file_url} target="_blank" rel="noopener noreferrer"
                            className="text-xs text-brand-primary hover:underline flex items-center gap-1">
                            <FileText className="w-3 h-3" />{ar ? "فتح" : "Open"}
                          </a>
                        )}
                      </div>
                    </div>
                    {d.notes && <p className="text-xs text-muted-foreground mt-2">{d.notes}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {activeTab === "movements" && (
            <div className="space-y-3">
              {loadingTab ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : movements.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{ar ? "لا توجد حركات" : "No movements"}</p>
              ) : movements.map((m) => (
                <Card key={m.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm">{m.type}</p>
                        <p className="text-xs text-muted-foreground">{m.date}</p>
                      </div>
                    </div>
                    {m.notes && <p className="text-xs text-muted-foreground mt-2">{m.notes}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {activeTab === "summary" && (
            <div className="space-y-4">
              {loadingTab ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : !summary ? (
                <p className="text-center text-muted-foreground py-8">{ar ? "لا توجد بيانات" : "No data"}</p>
              ) : (
                <>
                  <Card>
                    <CardContent className="p-4">
                      <p className="font-semibold mb-3">{ar ? "حضور الشهر الحالي" : "Current Month Attendance"} — {summary.month}</p>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: ar ? "حاضر" : "Present", val: summary.attendance.present, color: "text-emerald-600" },
                          { label: ar ? "غائب" : "Absent",  val: summary.attendance.absent,  color: "text-red-600" },
                          { label: ar ? "متأخر" : "Late",   val: summary.attendance.late,    color: "text-amber-600" },
                          { label: ar ? "إجازة" : "Leave",  val: summary.attendance.on_leave,color: "text-blue-600" },
                          { label: ar ? "أوفرتايم" : "OT",  val: `${summary.attendance.total_overtime_hours}h`, color: "text-purple-600" },
                          { label: ar ? "تأخير" : "Late min",val: `${summary.attendance.total_late_minutes}m`, color: "text-orange-600" },
                        ].map((item, i) => (
                          <div key={i} className="text-center p-2 bg-slate-50 rounded-lg">
                            <p className={`text-xl font-bold ${item.color}`}>{item.val}</p>
                            <p className="text-xs text-muted-foreground">{item.label}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                  {summary.leave_balances.length > 0 && (
                    <Card>
                      <CardContent className="p-4">
                        <p className="font-semibold mb-3">{ar ? "أرصدة الإجازات" : "Leave Balances"}</p>
                        <div className="space-y-2">
                          {summary.leave_balances.map((b, i) => (
                            <div key={i} className="flex items-center justify-between text-sm border-b pb-2 last:border-0">
                              <span>{b.leave_type}</span>
                              <div className="flex gap-4 text-xs">
                                <span className="text-muted-foreground">{ar ? "إجمالي" : "Total"}: {b.total}</span>
                                <span className="text-red-600">{ar ? "مستخدم" : "Used"}: {b.used}</span>
                                <span className="text-emerald-600 font-semibold">{ar ? "متبقي" : "Remaining"}: {b.remaining}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                  <Card>
                    <CardContent className="p-4">
                      <p className="font-semibold mb-3">{ar ? "الطلبات" : "Requests"}</p>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        {[
                          { label: ar ? "إجمالي" : "Total",    val: summary.requests.total,    color: "text-slate-700" },
                          { label: ar ? "معلق" : "Pending",    val: summary.requests.pending,   color: "text-amber-600" },
                          { label: ar ? "موافق" : "Approved",  val: summary.requests.approved,  color: "text-emerald-600" },
                          { label: ar ? "مرفوض" : "Rejected",  val: summary.requests.rejected,  color: "text-red-600" },
                        ].map((item, i) => (
                          <div key={i} className="p-2 bg-slate-50 rounded-lg">
                            <p className={`text-xl font-bold ${item.color}`}>{item.val}</p>
                            <p className="text-xs text-muted-foreground">{item.label}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          )}


          {activeTab === "credentials" && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">{ar ? "بيانات الدخول" : "Login Credentials"}</h3>

              <div className="rounded-lg border border-border p-4 bg-muted/30 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{ar ? "اسم الدخول المرجعي" : "Reference Login Username"}</p>
                    <p className="font-mono font-bold text-sm">{employee.employee_code || "—"}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {ar ? "لو تم إنشاء الحساب حديثاً أو إعادة تعيينه، استخدم هذه البيانات المبدئية." : "If the account was newly created or reset, use these initial credentials."}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{ar ? "كلمة المرور الافتراضية بعد الريسِت" : "Default Password After Reset"}</p>
                    <p className="font-mono font-bold text-sm">12345678</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {ar ? "يُطلب من الموظف تغييرها عند أول دخول." : "Employee will be asked to change it on first login."}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{ar ? "رابط الدخول" : "Login URL"}</p>
                    <p className="font-mono text-xs break-all">https://app.jssolutions-eg.com/login</p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{ar ? "ملاحظة" : "Note"}</p>
                    <p className="text-sm">
                      {ar ? "لو الحساب قديم ومختلف، استخدم زر إعادة تعيين كلمة المرور ثم ابعت البيانات للموظف." : "If this is an old account with different credentials, reset the password and share the updated credentials with the employee."}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-3 flex flex-wrap gap-2">
                  <Button
                    onClick={handleResetPassword}
                    disabled={actionLoading}
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    {ar ? "إعادة تعيين كلمة المرور" : "Reset Password"}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      const payload = ar
                        ? `بيانات الدخول:\nاسم الدخول المرجعي: ${employee.employee_code || "-"}\nكلمة المرور بعد الريسِت: 12345678\nرابط الدخول: https://app.jssolutions-eg.com/login`
                        : `Login Credentials:\nReference Username: ${employee.employee_code || "-"}\nPassword after reset: 12345678\nLogin URL: https://app.jssolutions-eg.com/login`;

                      navigator.clipboard.writeText(payload);
                      toast.success(ar ? "تم نسخ البيانات" : "Credentials copied");
                    }}
                  >
                    {ar ? "نسخ البيانات" : "Copy Credentials"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "attendance" && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">{ar ? "حضور آخر 30 يوم" : "Last 30 Days Attendance"}</h3>
              {tabDataLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : attendanceData.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{ar ? "لا توجد بيانات" : "No data"}</p>
              ) : (
                <div className="space-y-2">
                  {attendanceData.map((att, i) => (
                    <Card key={i}>
                      <CardContent className="p-3 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm">{att.date}</p>
                          <p className="text-xs text-muted-foreground">
                            {ar ? "دخول" : "In"}: {att.check_in || "—"} | {ar ? "خروج" : "Out"}: {att.check_out || "—"}
                          </p>
                        </div>
                        <Badge className={
                          att.status === "present" ? "bg-emerald-100 text-emerald-700" :
                          att.status === "late" ? "bg-amber-100 text-amber-700" :
                          att.status === "absent" ? "bg-red-100 text-red-700" :
                          att.status === "on_leave" ? "bg-blue-100 text-blue-700" :
                          "bg-gray-100 text-gray-700"
                        }>{att.status}</Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "leaves" && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">{ar ? "الإجازات" : "Leaves"}</h3>
              {tabDataLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : leavesData.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{ar ? "لا توجد إجازات" : "No leaves"}</p>
              ) : (
                <div className="space-y-2">
                  {leavesData.map((lv: any, i: number) => (
                    <Card key={i}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-sm">{lv.leave_type || lv.type || "—"}</p>
                            <p className="text-xs text-muted-foreground">
                              {lv.start_date} → {lv.end_date} ({lv.days_count || lv.days || "—"} {ar ? "يوم" : "days"})
                            </p>
                          </div>
                          <Badge>{lv.status}</Badge>
                        </div>
                        {lv.reason && <p className="text-xs text-muted-foreground mt-2">{lv.reason}</p>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "requests" && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">{ar ? "الطلبات" : "Requests"}</h3>
              {tabDataLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : requestsData.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{ar ? "لا توجد طلبات" : "No requests"}</p>
              ) : (
                <div className="space-y-2">
                  {requestsData.map((req: any, i: number) => (
                    <Card key={i}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-sm">{req.subject || req.type_name || "—"}</p>
                            <p className="text-xs text-muted-foreground">{req.created_at || req.date}</p>
                          </div>
                          <Badge>{req.status}</Badge>
                        </div>
                        {req.details && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{req.details}</p>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "folder" && (
            <EmployeeDocuments employeeId={employee.id} ar={ar} authH={authH} />
          )}

          {activeTab === "contract" && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">{ar ? "بيانات العقد" : "Contract Info"}</h3>

              {editMode ? (
                <div className="grid grid-cols-2 gap-4">
                  <FSel label={ar ? "نوع العقد" : "Contract Type"} value={form.contract_type} onChange={v => set("contract_type", v)}>
                    <option value="permanent">{ar ? "دائم" : "Permanent"}</option>
                    <option value="temporary">{ar ? "مؤقت" : "Temporary"}</option>
                    <option value="training">{ar ? "تدريب" : "Training"}</option>
                    <option value="freelance">{ar ? "عمل حر" : "Freelance"}</option>
                    <option value="part_time">{ar ? "دوام جزئي" : "Part Time"}</option>
                  </FSel>

                  {showContractEnd && (
                    <FField label={ar ? "تاريخ نهاية العقد" : "Contract End Date"} value={form.contract_end_date} onChange={v => set("contract_end_date", v)} type="date" />
                  )}

                  <FSel label={ar ? "مؤمن عليه؟" : "Has Insurance?"} value={form.has_insurance} onChange={v => set("has_insurance", v)}>
                    <option value="false">{ar ? "لا" : "No"}</option>
                    <option value="true">{ar ? "نعم" : "Yes"}</option>
                  </FSel>

                  {showInsurance && (
                    <>
                      <FField label={ar ? "رقم التأمين" : "Insurance Number"} value={form.insurance_number} onChange={v => set("insurance_number", v)} />
                      <FField label={ar ? "المرتب التأميني الخاص" : "Insurance Base Salary"} value={form.insurance_base_salary} onChange={v => set("insurance_base_salary", v)} placeholder={ar ? "اختياري - للسياسات المخصصة" : "Optional - for custom policies"} />
                    </>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-6">
                  <Field label={ar ? "نوع العقد" : "Contract Type"} value={contractTypeLabel(employee.contract_type, ar)} />
                  <Field label={ar ? "بداية العقد" : "Contract Start Date"} value={employee.contract_start_date} />
                  <Field label={ar ? "نهاية العقد" : "Contract End Date"} value={employee.contract_end_date} />
                  <Field label={ar ? "مدة العقد بالشهور" : "Contract Duration (Months)"} value={employee.contract_duration_months} />
                  <Field label={ar ? "مؤمن عليه" : "Has Insurance"} value={employee.has_insurance ? (ar ? "نعم" : "Yes") : (ar ? "لا" : "No")} />
                  <Field label={ar ? "رقم التأمين" : "Insurance Number"} value={employee.insurance_number} />
                  <Field label={ar ? "المرتب التأميني الخاص" : "Insurance Base Salary"} value={employee.insurance_base_salary ? String(employee.insurance_base_salary) : (ar ? "—" : "—")} />
                  <Field label={ar ? "تاريخ التأمين" : "Insurance Date"} value={employee.insurance_date} />
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      {showTerminateDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-red-600">{ar ? "انهاء خدمة الموظف" : "Terminate Employee"}</h3>
            <p className="text-sm text-muted-foreground">{displayName}</p>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">{ar ? "نوع انهاء الخدمة" : "Termination Type"}</label>
                <select
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  value={terminateForm.type}
                  onChange={e => setTerminateForm(p => ({ ...p, type: e.target.value }))}
                >
                  <option value="terminated">{ar ? "فصل من الخدمة" : "Terminated"}</option>
                  <option value="resigned">{ar ? "استقالة" : "Resigned"}</option>
                  <option value="retired">{ar ? "تقاعد" : "Retired"}</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-muted-foreground block mb-1">{ar ? "تاريخ انهاء الخدمة *" : "Termination Date *"}</label>
                <input
                  type="date"
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  value={terminateForm.date}
                  onChange={e => setTerminateForm(p => ({ ...p, date: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground block mb-1">{ar ? "سبب انهاء الخدمة *" : "Reason *"}</label>
                <textarea
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  rows={3}
                  placeholder={ar ? "اكتب السبب بالتفصيل..." : "Enter reason..."}
                  value={terminateForm.reason}
                  onChange={e => setTerminateForm(p => ({ ...p, reason: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowTerminateDialog(false)} disabled={actionLoading}>
                {ar ? "الغاء" : "Cancel"}
              </Button>
              <Button
                onClick={handleTerminate}
                disabled={actionLoading}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {actionLoading ? (ar ? "جاري..." : "Loading...") : (ar ? "تاكيد انهاء الخدمة" : "Confirm Terminate")}
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
