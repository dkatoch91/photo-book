import type { PageStyle } from './pageStyle';

type PageStylePanelProps = {
  style: PageStyle;
  onChange: (style: PageStyle) => void;
};

function PageStylePanel({ style, onChange }: PageStylePanelProps) {
  return (
    <fieldset
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px 20px',
        alignItems: 'center',
        marginBottom: 16,
        width: 'fit-content',
        maxWidth: '100%',
        boxSizing: 'border-box',
      }}
    >
      <legend>Page style</legend>
      <label>
        Background{' '}
        <input
          type="color"
          value={style.background}
          onChange={(event) => onChange({ ...style, background: event.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={style.paperTexture}
          onChange={(event) => onChange({ ...style, paperTexture: event.target.checked })}
        />{' '}
        Paper texture
      </label>
      <label>
        <input
          type="checkbox"
          checked={style.roundedCorners}
          onChange={(event) => onChange({ ...style, roundedCorners: event.target.checked })}
        />{' '}
        Rounded corners
      </label>
    </fieldset>
  );
}

export default PageStylePanel;
