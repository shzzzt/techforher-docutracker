import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilePlus, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

export default function NewDocument() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    control_number: "",
    classification: "",
    section: "COMMS",
    particulars: "",
    source_office: "",
    requestor: "",
    amount: "",
    received_date: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  const { data: existingDocs = [] } = useQuery({
    queryKey: ["documents-for-control-number"],
    queryFn: () => base44.entities.Document.list("-created_date", 1000),
  });

  const handleChange = (field, value) => {
    if (field === "classification") {
      const sectionByClassification = {
        "Commu Letter": "COMMS",
        "Purchase Request": "PROCUREMENT",
        "Request Letter": "MOBILIZATION",
      };
      setForm((prev) => ({
        ...prev,
        classification: value,
        section: sectionByClassification[value] || prev.section,
      }));
      return;
    }
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    const nextControlNumber = generateControlNumber(form.received_date, existingDocs);
    setForm((prev) => ({ ...prev, control_number: nextControlNumber }));
  }, [form.received_date, existingDocs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.classification || !form.particulars || !form.received_date) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);

    let file_url = "";
    if (file) {
      const result = await base44.integrations.Core.UploadFile({ file });
      file_url = result.file_url;
    }

    const me = await base44.auth.me();

    const docData = {
      ...form,
      amount: form.amount ? parseFloat(form.amount) : undefined,
      file_url,
      status: "Pending Receipt",
      current_holder: me.email,
      current_holder_name: me.full_name,
    };

    const newDoc = await base44.entities.Document.create(docData);

    await base44.entities.DocumentAction.create({
      document_id: newDoc.id,
      action_type: "Created",
      from_user: me.email,
      from_user_name: me.full_name,
      notes: "Document received and logged into the system",
      new_status: "Pending Receipt",
    });

    toast.success("Document created successfully!");
    navigate(`/documents/${newDoc.id}`);
    setIsSubmitting(false);
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-3">
        <FilePlus className="w-8 h-8 text-primary" />
        New Document
      </h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Document Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Row 1: Control Number + Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-base font-semibold">
                  Control Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={form.control_number}
                  readOnly
                  placeholder="Auto-generated"
                  className="h-12 text-lg"
                />
                <p className="text-xs text-muted-foreground">
                  Auto format: MMDDNNN (e.g., 0325001)
                </p>
              </div>
              <div className="space-y-2">
                <Label className="text-base font-semibold">
                  Date Received <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={form.received_date}
                  onChange={(e) => handleChange("received_date", e.target.value)}
                  className="h-12 text-lg"
                />
              </div>
            </div>

            {/* Classification + Section row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-base font-semibold">
                  Classification <span className="text-red-500">*</span>
                </Label>
                <Select value={form.classification} onValueChange={(v) => handleChange("classification", v)}>
                  <SelectTrigger className="h-12 text-base">
                    <SelectValue placeholder="Select document type..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Commu Letter">Commu Letter</SelectItem>
                    <SelectItem value="Purchase Request">Purchase Request</SelectItem>
                    <SelectItem value="Request Letter">Request Letter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-base font-semibold">
                  Section / Department <span className="text-red-500">*</span>
                </Label>
                <Select value={form.section} onValueChange={(v) => handleChange("section", v)}>
                  <SelectTrigger className="h-12 text-base">
                    <SelectValue placeholder="Select section..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="COMMS">Communications</SelectItem>
                    <SelectItem value="PROCUREMENT">Procurement</SelectItem>
                    <SelectItem value="MOBILIZATION">Mobilization</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Particulars */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                Particulars / Subject <span className="text-red-500">*</span>
              </Label>
              <Textarea
                value={form.particulars}
                onChange={(e) => handleChange("particulars", e.target.value)}
                placeholder="Describe the document..."
                className="text-base min-h-[100px]"
              />
            </div>

            {/* Source Office + Requestor */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-base font-semibold">Source Office</Label>
                <Input
                  value={form.source_office}
                  onChange={(e) => handleChange("source_office", e.target.value)}
                  placeholder="e.g., City Agriculture Office"
                  className="h-12 text-base"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-base font-semibold">Requestor</Label>
                <Input
                  value={form.requestor}
                  onChange={(e) => handleChange("requestor", e.target.value)}
                  placeholder="Name of requestor"
                  className="h-12 text-base"
                />
              </div>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">Amount (₱)</Label>
              <Input
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => handleChange("amount", e.target.value)}
                placeholder="0.00"
                className="h-12 text-lg"
              />
            </div>

            {/* File Upload */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">Upload Document Scan</Label>
              <div className="border-2 border-dashed rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
                <Upload className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                <Input
                  type="file"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="h-12 text-base cursor-pointer"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                />
                <p className="text-sm text-muted-foreground mt-2">
                  Accepts PDF, DOC, JPG, PNG files
                </p>
              </div>
            </div>

            {/* Remarks */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">Remarks (optional)</Label>
              <Textarea
                value={form.remarks}
                onChange={(e) => handleChange("remarks", e.target.value)}
                placeholder="Any additional notes..."
                className="text-base"
              />
            </div>

            {/* Submit */}
            <div className="flex gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                className="h-14 px-8 text-lg"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-14 px-8 text-lg font-semibold bg-primary hover:bg-primary/90 flex-1"
              >
                {isSubmitting ? (
                  <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                ) : (
                  <FilePlus className="w-6 h-6 mr-2" />
                )}
                Save Document
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function generateControlNumber(receivedDate, documents) {
  const [year, month, day] = (receivedDate || "").split("-");
  if (!year || !month || !day) return "";

  const prefix = `${month}${day}`;
  const suffixes = documents
    .filter((doc) => doc.received_date === receivedDate && typeof doc.control_number === "string")
    .map((doc) => doc.control_number)
    .filter((controlNo) => controlNo.startsWith(prefix) && controlNo.length >= 7)
    .map((controlNo) => Number(controlNo.slice(4)))
    .filter((value) => Number.isFinite(value));

  const nextSeq = (suffixes.length ? Math.max(...suffixes) : 0) + 1;
  return `${prefix}${String(nextSeq).padStart(3, "0")}`;
}