<template>
  <div class="point-picker" :class="{ 'is-disabled': disabledState }">
    <!-- Disabled placeholder. The interface stays in the DOM (so the
         field still renders) but every interaction is no-op until the
         editor wires `app_config.festival_plan` to a Directus file. -->
    <div v-if="loading" class="state state-info">
      Loading plan from
      <code>{{ sourceCollection }}.{{ sourceField }}</code>…
    </div>

    <div v-else-if="error" class="state state-error">
      Couldn't load the plan image: {{ error }}
    </div>

    <div v-else-if="!planAssetId" class="state state-disabled">
      <strong>Point Picker is disabled.</strong>
      Upload a plan image and assign it to
      <code>{{ sourceCollection }}.{{ sourceField }}</code>
      to start placing points.
    </div>

    <div v-else class="image-wrap">
      <img
        ref="imgEl"
        :src="planUrl"
        alt="Click to set point"
        draggable="false"
        @load="onImageLoad"
        @click="onImageClick"
      />
      <div
        v-if="value && naturalSize"
        class="marker"
        :style="markerStyle"
      ></div>
    </div>

    <div v-if="planAssetId" class="readout">
      <template v-if="value">
        <code>{{ JSON.stringify(value) }}</code>
        <span v-if="naturalSize" class="hint">
          (image natural size: {{ naturalSize.width }} ×
          {{ naturalSize.height }})
        </span>
        <button type="button" class="clear" @click="clear">Clear</button>
      </template>
      <template v-else>
        <span class="hint">
          Click anywhere on the plan to set a point.
        </span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useApi } from '@directus/extensions-sdk';

interface PlanPoint {
  x: number;
  y: number;
}

// Standard props every Directus interface receives (see
// app/src/components/v-form/components/form-field-interface.vue) plus
// our own option props spread from `meta.options`.
const props = withDefaults(
  defineProps<{
    value?: PlanPoint | null;
    disabled?: boolean;
    loading?: boolean;
    width?: string;
    collection?: string;
    field?: string;
    primaryKey?: string | number | null;
    autofocus?: boolean;
    direction?: 'ltr' | 'rtl';
    sourceCollection?: string | null;
    sourceField?: string | null;
    markerColor?: string | null;
  }>(),
  {
    value: null,
    disabled: false,
    loading: false,
    width: 'full',
    collection: '',
    field: '',
    primaryKey: null,
    autofocus: false,
    direction: 'ltr',
    sourceCollection: 'app_config',
    sourceField: 'festival_plan',
    markerColor: '#FF3B30',
  },
);

const emit = defineEmits<{
  (e: 'input', value: PlanPoint | null): void;
}>();

const api = useApi();

const imgEl = ref<HTMLImageElement | null>(null);
const naturalSize = ref<{ width: number; height: number } | null>(null);
const planAssetId = ref<string | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

const sourceCollection = computed(
  () => props.sourceCollection || 'app_config',
);
const sourceField = computed(() => props.sourceField || 'festival_plan');

const disabledState = computed(
  () => props.disabled || !planAssetId.value || !!error.value,
);

const planUrl = computed(() => {
  if (!planAssetId.value) return null;
  // Build against the SDK's API base so this works when the admin app
  // is served from a different origin than the API.
  const base = (api.defaults.baseURL ?? '').replace(/\/$/, '');
  return `${base}/assets/${planAssetId.value}`;
});

async function loadPlanReference() {
  loading.value = true;
  error.value = null;
  try {
    const res = await api.get(`/items/${sourceCollection.value}`, {
      params: { fields: sourceField.value },
    });
    // Singleton items return `{ data: { … } }`; defensively handle the
    // array shape in case the user points us at a non-singleton.
    const payload = res?.data?.data;
    const row = Array.isArray(payload) ? payload[0] : payload;
    const ref = row?.[sourceField.value];

    if (typeof ref === 'string' && ref.length > 0) {
      planAssetId.value = ref;
    } else if (ref && typeof ref === 'object' && typeof ref.id === 'string') {
      // Some queries hydrate the relation to `{ id, … }` instead of just
      // a UUID — accept either shape.
      planAssetId.value = ref.id;
    } else {
      planAssetId.value = null;
    }
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Unknown error';
    planAssetId.value = null;
  } finally {
    loading.value = false;
  }
}

onMounted(loadPlanReference);

function onImageLoad() {
  const el = imgEl.value;
  if (!el) return;
  naturalSize.value = { width: el.naturalWidth, height: el.naturalHeight };
}

function onImageClick(event: MouseEvent) {
  if (disabledState.value) return;
  const el = imgEl.value;
  if (!el) return;

  // Translate click → image's NATURAL pixel space. Saving in CSS
  // pixels would change meaning every time someone resized their
  // browser; the Flutter app reads natural-pixel coords.
  const rect = el.getBoundingClientRect();
  const cssX = event.clientX - rect.left;
  const cssY = event.clientY - rect.top;
  const scaleX = el.naturalWidth / rect.width;
  const scaleY = el.naturalHeight / rect.height;

  emit('input', {
    x: Math.round(cssX * scaleX),
    y: Math.round(cssY * scaleY),
  });
}

function clear() {
  emit('input', null);
}

const markerStyle = computed(() => {
  if (!props.value || !naturalSize.value || !imgEl.value) return {};
  const rect = imgEl.value.getBoundingClientRect();
  const scaleX = rect.width / naturalSize.value.width;
  const scaleY = rect.height / naturalSize.value.height;
  return {
    left: `${props.value.x * scaleX}px`,
    top: `${props.value.y * scaleY}px`,
    background: props.markerColor ?? '#FF3B30',
    boxShadow: `0 0 0 4px ${props.markerColor ?? '#FF3B30'}33`,
  };
});
</script>

<style scoped>
.point-picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.point-picker.is-disabled .image-wrap img {
  cursor: not-allowed;
  filter: grayscale(0.4) brightness(0.95);
}

.state {
  padding: 16px;
  border-radius: 6px;
  font-size: 14px;
  line-height: 1.45;
}

.state code {
  background: var(--background-subdued);
  padding: 1px 4px;
  border-radius: 3px;
}

.state-info {
  border: 1px dashed var(--border-subdued);
  color: var(--foreground-subdued);
}

.state-error {
  border: 1px solid var(--danger);
  color: var(--danger);
  background: var(--danger-10);
}

.state-disabled {
  border: 1px dashed var(--border-subdued);
  color: var(--foreground-subdued);
}

.state-disabled strong {
  display: block;
  color: var(--foreground-normal);
  margin-bottom: 4px;
}

.image-wrap {
  position: relative;
  display: inline-block;
  border-radius: 6px;
  overflow: hidden;
  background: var(--background-subdued);
  border: 1px solid var(--border-subdued);
  user-select: none;
}

.image-wrap img {
  display: block;
  max-width: 100%;
  height: auto;
  cursor: crosshair;
}

.marker {
  position: absolute;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  /* translate(-50%, -50%) so the saved (x, y) describes the dot's
     center, matching how clicks were captured. */
  transform: translate(-50%, -50%);
  pointer-events: none;
  border: 2px solid #fff;
}

.readout {
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: var(--family-monospace);
  font-size: 13px;
  color: var(--foreground-normal);
}

.readout .hint {
  color: var(--foreground-subdued);
}

.readout .clear {
  margin-left: auto;
  background: transparent;
  border: 1px solid var(--border-subdued);
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 12px;
  color: var(--foreground-subdued);
  cursor: pointer;
}

.readout .clear:hover {
  color: var(--danger);
  border-color: var(--danger);
}
</style>
