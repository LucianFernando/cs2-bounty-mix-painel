export default function ProgressDots({ count, total, activeColor }) {
  return (
    <div>
      <div className="flex gap-1 flex-wrap">{Array.from({ length: total }).map((_, i) => <span key={i} className="w-4 h-4 rounded-full border" style={i < count ? { backgroundColor: activeColor, borderColor: activeColor } : { borderColor: activeColor + "66" }} />)}</div>
    </div>
  );
}
