import React from "react";

interface TargetLevelModalProps {
  isOpen: boolean;
  currentLevel: "professionals" | "general" | "widest";
  onClose: () => void;
  onSave: (level: "professionals" | "general" | "widest") => void;
}

export function TargetLevelModal({ isOpen, currentLevel, onClose, onSave }: TargetLevelModalProps) {
  const [selectedLevel, setSelectedLevel] = React.useState<"professionals" | "general" | "widest">(
    currentLevel,
  );

  React.useEffect(() => {
    setSelectedLevel(currentLevel);
  }, [currentLevel]);

  if (!isOpen) return null;

  const levels = [
    {
      id: "professionals" as const,
      title: "Professionals",
      description: "Reserved for technical writing that has a clear audience.",
      subtext: "You're writing for a population that can read at university graduate level.",
    },
    {
      id: "general" as const,
      title: "General public",
      description: "Recommended for most public communications.",
      subtext: "This assumes a minimum reading level of a Secondary 1-2 student.",
    },
    {
      id: "widest" as const,
      title: "Widest reach",
      description: "Recommended for critical and essential service communications.",
      subtext:
        "You're aiming for near-universally accessible content. The content will be assessed against Primary 6 reading levels.",
    },
  ];

  const handleSave = () => {
    onSave(selectedLevel);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backdropFilter: "blur(4px)", backgroundColor: "rgba(242, 244, 241, 0.4)" }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg p-6 max-w-[642px] w-full mx-4 border border-[#cbd5e1]"
        style={{ boxShadow: "0px 0px 4px 2px rgba(0, 0, 0, 0.1)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-6">
          <h2
            className="text-[24px] font-normal text-[#2c492e] leading-[28px] mb-1"
            style={{ fontFamily: "DM Sans" }}
          >
            Who are you writing for?
          </h2>
          <p
            className="text-[14px] font-normal text-[#64748b] leading-[20px]"
            style={{ fontFamily: "DM Sans" }}
          >
            Tell us more about your target audience to get an accurate analysis.
          </p>
        </div>

        {/* Radio Options */}
        <div className="space-y-3 mb-6">
          {levels.map((level) => (
            <label
              key={level.id}
              className={`flex items-start p-4 rounded-md border cursor-pointer transition-all ${
                selectedLevel === level.id
                  ? "bg-[#ebf1eb] border-[#2c492e]"
                  : "bg-white border-[#cbd5e1] hover:border-[#2c492e]"
              }`}
            >
              <input
                type="radio"
                name="targetLevel"
                value={level.id}
                checked={selectedLevel === level.id}
                onChange={() => setSelectedLevel(level.id)}
                className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] flex-shrink-0"
              />
              <div className="flex-1">
                <p
                  className="text-[14px] font-semibold text-[#2c492e] leading-[20px] mb-1"
                  style={{ fontFamily: "DM Sans" }}
                >
                  {level.title}
                </p>
                <p
                  className="text-[12px] font-normal text-[#64748b] leading-[16px] mb-1"
                  style={{ fontFamily: "DM Sans" }}
                >
                  {level.description}
                </p>
                <p
                  className="text-[12px] font-normal text-[#64748b] leading-[16px]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  {level.subtext}
                </p>
              </div>
            </label>
          ))}
        </div>

        {/* Button */}
        <button
          onClick={handleSave}
          className="w-full bg-[#2c492e] text-white rounded-md px-4 py-2 text-[14px] font-medium leading-[24px] hover:bg-[#1f3321] transition-colors"
          style={{ fontFamily: "Inter" }}
        >
          Save changes
        </button>
      </div>
    </div>
  );
}
