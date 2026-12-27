import { api, errorText } from "@/services/api";
import { queryClient } from "@/lib/queryClient";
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

export async function fetchAvailableVehicles(params = {}) {
  const { data } = await api.get("/availability/vehicles", { params });
  return data;
}

export async function fetchAvailableInstructors(params = {}) {
  const { data } = await api.get("/availability/instructors", { params });
  return data;
}

export async function fetchAvailableSlots(params = {}) {
  const { data } = await api.get("/availability/slots", { params });
  return data;
}

export async function bookLessonApi(payload) {
  const { data } = await api.post("/lessons/book", payload);
  queryClient.invalidateQueries({ queryKey: ["state"] });
  queryClient.invalidateQueries({ queryKey: ["availability"] });
  queryClient.invalidateQueries({ queryKey: ["my-lessons"] });
  if (payload?.student_id) {
    queryClient.invalidateQueries({
      queryKey: ["student-profile", Number(payload.student_id)],
    });
  }
  return data;
}

export async function fetchMyLessons() {
  const { data } = await api.get("/lessons/my-lessons");
  return data;
}

export async function fetchStudentProfile(studentId) {
  const { data } = await api.get(`/students/${studentId}/profile`);
  return data;
}

export async function fetchAuditHistory(limitRows = 100, offset = 0) {
  const { data } = await api.get("/history", {
    params: { limit_rows: limitRows, offset },
  });
  return data;
}

export async function rescheduleLessonApi(lessonId, payload) {
  const { data } = await api.patch(`/lessons/${lessonId}/reschedule`, payload);
  queryClient.invalidateQueries({ queryKey: ["state"] });
  queryClient.invalidateQueries({ queryKey: ["availability"] });
  queryClient.invalidateQueries({ queryKey: ["my-lessons"] });
  return data;
}

export async function cancelLessonApi(lessonId, payload) {
  const { data } = await api.patch(`/lessons/${lessonId}/cancel`, payload);
  queryClient.invalidateQueries({ queryKey: ["state"] });
  queryClient.invalidateQueries({ queryKey: ["availability"] });
  queryClient.invalidateQueries({ queryKey: ["my-lessons"] });
  return data;
}

export async function adminReassignLesson(lessonId, payload) {
  const { data } = await api.patch(`/admin/lessons/${lessonId}/reassign`, payload);
  queryClient.invalidateQueries({ queryKey: ["state"] });
  queryClient.invalidateQueries({ queryKey: ["availability"] });
  queryClient.invalidateQueries({ queryKey: ["my-lessons"] });
  return data;
}

export async function submitCourseReview(payload) {
  const { data } = await api.post("/lessons/review", payload);
  queryClient.invalidateQueries({ queryKey: ["state"] });
  return data;
}

export async function fetchAiSuggestions() {
  const { data } = await api.get("/ai/suggestions");
  return data;
}

export async function sendAiMessage(payload) {
  const { data } = await api.post("/ai/chat", payload);
  return data;
}

export async function fetchAiHistory(conversationId = null) {
  const { data } = await api.get("/ai/history", {
    params: conversationId ? { conversation_id: conversationId } : {},
  });
  return data;
}

export async function clearAiHistory(conversationId = null) {
  const { data } = await api.delete("/ai/history", {
    params: conversationId ? { conversation_id: conversationId } : {},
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
  queryClient.invalidateQueries({ queryKey: ["state"] });
  queryClient.invalidateQueries({
    queryKey: ["student-profile", Number(ownerId)],
  });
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
          queryClient.invalidateQueries({ queryKey: ["state"] });
          queryClient.invalidateQueries({ queryKey: ["metrics"] });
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
