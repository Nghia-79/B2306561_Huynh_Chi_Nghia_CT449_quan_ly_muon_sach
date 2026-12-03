<!-- component thanh phân trang dùng chung cho danh sách sách và danh sách phiếu mượn -->
<script setup>
import { computed } from "vue";

const props = defineProps({
  page: { type: Number, required: true },
  totalPages: { type: Number, required: true },
  total: { type: Number, default: 0 },
});

const emit = defineEmits(["change"]);

// tạo danh sách số trang hiển thị gọn xung quanh trang hiện tại
const pages = computed(() => {
  const list = [];
  const start = Math.max(1, props.page - 2);
  const end = Math.min(props.totalPages, props.page + 2);
  for (let i = start; i <= end; i += 1) {
    list.push(i);
  }
  return list;
});

function goTo(target) {
  if (target < 1 || target > props.totalPages || target === props.page) return;
  emit("change", target);
}
</script>

<template>
  <div
    v-if="totalPages > 1"
    class="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4"
  >
    <div class="small text-muted">
      Trang <strong>{{ page }}</strong> / {{ totalPages }}
      <span v-if="total"> ({{ total }} kết quả)</span>
    </div>

    <nav aria-label="Phân trang">
      <ul class="pagination pagination-sm mb-0">
        <li class="page-item" :class="{ disabled: page <= 1 }">
          <button class="page-link" type="button" @click="goTo(page - 1)">
            <i class="bi bi-chevron-left"></i>
          </button>
        </li>

        <li
          v-for="p in pages"
          :key="p"
          class="page-item"
          :class="{ active: p === page }"
        >
          <button class="page-link" type="button" @click="goTo(p)">
            {{ p }}
          </button>
        </li>

        <li class="page-item" :class="{ disabled: page >= totalPages }">
          <button class="page-link" type="button" @click="goTo(page + 1)">
            <i class="bi bi-chevron-right"></i>
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>
