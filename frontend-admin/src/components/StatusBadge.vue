<!-- component hiển thị nhãn màu chuẩn cho trạng thái phiếu mượn, tài khoản và chức vụ nhân viên -->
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

const badge = computed(() => {
  if (props.overdue && props.status === "DangMuon") {
    return {
      label: "Quá hạn",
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
      label: "Hoạt động",
      cls: "bg-success-subtle text-success border border-success-subtle",
      icon: "bi-check-circle",
    },
    BiKhoa: {
      label: "Bị khóa",
      cls: "bg-danger-subtle text-danger border border-danger-subtle",
      icon: "bi-lock-fill",
    },
    Admin: {
      label: "Quản trị viên",
      cls: "bg-dark text-warning",
      icon: "bi-shield-fill-check",
    },
    ThuThu: {
      label: "Thủ thư",
      cls: "bg-info-subtle text-info-emphasis border border-info-subtle",
      icon: "bi-person-badge",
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
    :class="badge.cls"
  >
    <i class="bi" :class="badge.icon"></i>
    <span>{{ badge.label }}</span>
  </span>
</template>
