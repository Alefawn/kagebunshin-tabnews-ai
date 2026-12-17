export default function Marca({ subtitulo = 'Gestão integrada' }: { subtitulo?: string }) {
  return (
    <>
      <img className="brand-logo" src="/manager-mark.png" alt="" width={66} height={38} decoding="async" />
      <span className="brand-text">
        <strong>Manager</strong>
        <small>{subtitulo}</small>
      </span>
    </>
  );
}
