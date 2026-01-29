interface GaugeChartProps {
  gradeLevel: number;
  educationLevel: string;
}

export function GaugeChart({ gradeLevel, educationLevel }: GaugeChartProps) {
  // Convert grade level to percentage (0-100)
  // FK grade 0-20, map to 0-100%
  const maxGrade = 20;
  const percentage = Math.min((gradeLevel / maxGrade) * 100, 100);

  // Determine color based on grade level
  const getColor = () => {
    if (gradeLevel <= 9) return "#2A7730"; // Green - Primary
    if (gradeLevel <= 12) return "#A8C832"; // Yellow-green
    if (gradeLevel <= 14) return "#FFE923"; // Yellow
    if (gradeLevel <= 16) return "#ED9D28"; // Orange
    return "#D32F2F"; // Red
  };

  const color = getColor();

  return (
    <div className="w-full">
      {/* Horizontal bar */}
      <div className="relative w-full h-[12px] rounded-full overflow-hidden mb-4">
        {/* Background gradient */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: "linear-gradient(to right, #2A7730 0%, #FFE923 50%, #D32F2F 100%)",
          }}
        />

        {/* Indicator dot */}
        <div
          className="absolute top-1/2 -translate-y-1/2 rounded-full border-[6px] bg-white transition-all duration-300"
          style={{
            borderColor: color,
            width: "26px",
            height: "26px",
            left: `calc(${percentage}% - 13px)`,
          }}
        />
      </div>

      {/* Education level label */}
      <div className="text-center">
        <p className="text-[20px] font-semibold text-[#4f4d4d]" style={{ fontFamily: "DM Sans" }}>
          {educationLevel}
        </p>
      </div>
    </div>
  );
}
