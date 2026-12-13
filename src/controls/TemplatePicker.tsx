import { LAYOUT_TEMPLATES, TEMPLATE_NAMES } from '../layout/templates/layoutTemplates';
import type { TemplateName } from '../layout/templates/layoutTemplates';

const PREVIEW_WIDTH = 400;
const PREVIEW_HEIGHT = 520;
const PREVIEW_GAP = 28;
const SAMPLE_ASPECTS = [1.5, 0.75, 1, 1.4, 0.8];
const PREVIEW_PHOTO_COUNT: Record<TemplateName, number> = { grid: 4, hero: 4, mosaic: 5, single: 1 };

function samplePhotos(count: number) {
  return SAMPLE_ASPECTS.slice(0, count).map((aspect, index) => ({
    id: `sample-${index}`,
    naturalWidth: aspect * 100,
    naturalHeight: 100,
  }));
}

function previewBoxes(template: TemplateName) {
  return LAYOUT_TEMPLATES[template](samplePhotos(PREVIEW_PHOTO_COUNT[template]), PREVIEW_WIDTH, PREVIEW_HEIGHT, {
    columns: 2,
    gap: PREVIEW_GAP,
  });
}

function templateLabel(name: TemplateName): string {
  return name[0].toUpperCase() + name.slice(1);
}

function LayoutPreview({ template }: { template: TemplateName }) {
  return (
    <svg viewBox={`0 0 ${PREVIEW_WIDTH} ${PREVIEW_HEIGHT}`} aria-hidden="true" focusable="false">
      <rect
        x="12"
        y="12"
        width={PREVIEW_WIDTH - 24}
        height={PREVIEW_HEIGHT - 24}
        rx="28"
        fill="none"
        stroke="currentColor"
        strokeWidth="24"
        opacity="0.5"
      />
      {previewBoxes(template).map((box) => (
        <rect key={box.id} x={box.x} y={box.y} width={box.width} height={box.height} rx="16" fill="currentColor" />
      ))}
    </svg>
  );
}

type TemplatePickerProps = { value: TemplateName; onChange: (template: TemplateName) => void };

function TemplatePicker({ value, onChange }: TemplatePickerProps) {
  return (
    <div role="group" aria-label="Template" className="segmented">
      {TEMPLATE_NAMES.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === value}
          aria-label={`${templateLabel(name)} layout`}
          onClick={() => onChange(name)}
        >
          <LayoutPreview template={name} />
          <span aria-hidden="true">{templateLabel(name)}</span>
        </button>
      ))}
    </div>
  );
}

export default TemplatePicker;
