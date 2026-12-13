import type { CSSProperties } from 'react';
import { DARK_PAPERS, LIGHT_PAPERS } from './pageStyle';
import type { PageStyle, PaperColor } from './pageStyle';
import Switch from './controls/Switch';

type PageStylePanelProps = {
  style: PageStyle;
  showDarkPapers: boolean;
  onChange: (style: PageStyle) => void;
};

function PageStylePanel({ style, showDarkPapers, onChange }: PageStylePanelProps) {
  const background = style.background.toLowerCase();
  const isPreset = (papers: PaperColor[]) => papers.some(({ value }) => value === background);
  const darkRowVisible = showDarkPapers || isPreset(DARK_PAPERS);
  const isCustom = !isPreset(LIGHT_PAPERS) && !(darkRowVisible && isPreset(DARK_PAPERS));
  const setBackground = (value: string) => onChange({ ...style, background: value });
  const renderSwatch = ({ name, value }: PaperColor) => (
    <input
      key={value}
      type="radio"
      name="page-colour"
      className="swatch"
      aria-label={name}
      title={name}
      value={value}
      checked={background === value}
      onChange={() => setBackground(value)}
      style={{ background: value }}
    />
  );

  return (
    <fieldset className="control-group">
      <legend className="control-group-title">Page style</legend>
      <div className="swatch-rows" role="radiogroup" aria-label="Page colour">
        <div className="swatches">
          {LIGHT_PAPERS.map(renderSwatch)}
          <span
            className={`swatch swatch-custom${isCustom ? ' is-selected' : ''}`}
            title="Custom colour"
            style={{ '--swatch-color': style.background } as CSSProperties}
          >
            <input
              type="color"
              aria-label={isCustom ? `Custom colour, ${style.background}, selected` : 'Custom colour'}
              value={style.background}
              onChange={(event) => setBackground(event.target.value)}
            />
          </span>
        </div>
        {darkRowVisible && <div className="swatches swatches-dark">{DARK_PAPERS.map(renderSwatch)}</div>}
      </div>
      <Switch
        label="Paper texture"
        checked={style.paperTexture}
        onChange={(paperTexture) => onChange({ ...style, paperTexture })}
      />
      <Switch
        label="Rounded corners"
        checked={style.roundedCorners}
        onChange={(roundedCorners) => onChange({ ...style, roundedCorners })}
      />
    </fieldset>
  );
}

export default PageStylePanel;
