import { api } from "@/services/api";
import { queryClient } from "@/lib/queryClient";
import { errorText } from "@/services/api";
import { toast } from "@/utils/modalHelpers";

export async function fetchSchool() {
  const { data } = await api.get("/school");
  return data;
}

export async function submitEnquiry(payload) {
  const { data } = await api.post("/enquiries", payload);
  return data;
}

export async function fetchAvailability({ day, female }) {
  const { data } = await api.get("/availability", {
    params: { day, female },
  });
  return data;
}

export async function fetchMetrics(range) {
  const { data } = await api.get(`/metrics${range}`);
  return data;
}

export async function askAnalyst(range, payload) {
  const { data } = await api.post(`/analyst${range}`, payload);
  return data;
}

export async function fetchCoachReport(studentId, hindi = false) {
  const { data } = await api.get(`/coach/${studentId}?hindi=${hindi}`);
  return data;
}

export async function draftEnquiryReply(leadId, hindi = false) {
  const { data } = await api.post(`/draft/${leadId}?hindi=${hindi}`);
  return data;
}

export async function extractDocumentOCR(docId) {
  const { data } = await api.post(`/extract/${docId}`);
  return data;
}

export async function uploadDocument(ownerId, docType, file) {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await api.post(`/files/${ownerId}/${docType}`, fd);
  queryClient.invalidateQueries();
  return data;
}

export async function openRazorpayCheckout() {
  try {
    const { data } = await api.post("/order");
    if (typeof window !== "undefined" && !window.Razorpay) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    new window.Razorpay({
      ...data,
      name: "FirstGear · Test mode",
      handler: async (payload) => {
        try {
          await api.post("/verify", payload);
          queryClient.invalidateQueries();
          toast("Test payment verified");
        } catch (err) {
          toast(errorText(err));
        }
      },
    }).open();
  } catch (err) {
    toast(errorText(err));
  }
}
