<!-- component hiển thị nhãn màu chuẩn hóa cho trạng thái phiếu mượn và trạng thái thẻ độc giả -->
<script setup>
import { computed } from "vue";

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
  overdue: {
    type: Boolean,
    default: false,
  },
});

// quy đổi mã trạng thái sang nhãn tiếng việt, màu nền và icon tương ứng
const badgeConfig = computed(() => {
  if (props.overdue && props.status === "DangMuon") {
    return {
      label: "Quá hạn trả",
      cls: "bg-danger-subtle text-danger border border-danger-subtle",
      icon: "bi-exclamation-octagon-fill",
    };
  }

  const map = {
    ChoDuyet: {
      label: "Chờ duyệt",
      cls: "bg-warning-subtle text-warning-emphasis border border-warning-subtle",
      icon: "bi-hourglass-split",
    },
    DangMuon: {
      label: "Đang mượn",
      cls: "bg-primary-subtle text-primary-emphasis border border-primary-subtle",
      icon: "bi-book",
    },
    DaTra: {
      label: "Đã trả",
      cls: "bg-success-subtle text-success border border-success-subtle",
      icon: "bi-check-circle-fill",
    },
    TuChoi: {
      label: "Từ chối",
      cls: "bg-danger-subtle text-danger border border-danger-subtle",
      icon: "bi-x-circle-fill",
    },
    DaHuy: {
      label: "Đã hủy",
      cls: "bg-secondary-subtle text-secondary border border-secondary-subtle",
      icon: "bi-slash-circle",
    },
    HoatDong: {
      label: "Đang hoạt động",
      cls: "bg-success-subtle text-success border border-success-subtle",
      icon: "bi-shield-check",
    },
    BiKhoa: {
      label: "Đang bị khóa",
      cls: "bg-danger-subtle text-danger border border-danger-subtle",
      icon: "bi-lock-fill",
    },
  };

  return (
    map[props.status] || {
      label: props.status,
      cls: "bg-light text-dark border",
      icon: "bi-dot",
    }
  );
});
</script>

<template>
  <span
    class="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1 fw-semibold"
    :class="badgeConfig.cls"
  >
    <i class="bi" :class="badgeConfig.icon"></i>
    <span>{{ badgeConfig.label }}</span>
  </span>
</template>
