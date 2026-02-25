import { cn } from "../lib/cn";

interface TargetAudienceOptionProps {
  value: string;
  name: string;
  title: string;
  main: string;
  additional: string;
  selected: boolean;
  onChange: () => void;
}

export const TargetAudienceOption = ({
  value,
  name,
  title,
  main,
  additional,
  selected,
  onChange,
}: TargetAudienceOptionProps) => (
  <label
    aria-label={title}
    className={cn(
      "radio-card flex items-start p-2 rounded-md border cursor-pointer sm:p-2.5 lg:p-3",
      selected ? "radio-card-selected bg-[#ebf1eb] border-[#2c492e]" : "bg-white border-[#cbd5e1]",
    )}
  >
    <input
      type="radio"
      name={name}
      value={value}
      checked={selected}
      onChange={onChange}
      className="mt-0.5 mr-2.5 lg:mt-1 lg:mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] shrink-0"
    />
    <div className="flex-1 min-w-0">
      <p className="text-[13px] font-semibold text-[#2c492e] leading-[18px] mb-0.5 lg:text-[14px] lg:leading-[20px] lg:mb-1">
        {title}
      </p>
      <p className="text-[11px] font-normal text-[#64748b] leading-[15px] lg:text-[12px] lg:leading-[16px] lg:mb-1">
        {main}
      </p>
      <p className="hidden lg:block text-[12px] font-normal text-[#64748b] leading-[16px]">
        {additional}
      </p>
    </div>
  </label>
);
