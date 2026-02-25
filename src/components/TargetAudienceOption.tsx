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
      "radio-card flex cursor-pointer items-start rounded-md border p-2 sm:p-2.5 lg:p-3",
      selected ? "radio-card-selected border-[#2c492e] bg-[#ebf1eb]" : "border-[#cbd5e1] bg-white",
    )}
  >
    <input
      type="radio"
      name={name}
      value={value}
      checked={selected}
      onChange={onChange}
      className="mt-0.5 mr-2.5 h-4 w-4 shrink-0 border-[#cbd5e1] text-[#2c492e] focus:ring-[#2c492e] lg:mt-1 lg:mr-3"
    />
    <div className="min-w-0 flex-1">
      <p className="mb-0.5 text-[13px] leading-[18px] font-semibold text-[#2c492e] lg:mb-1 lg:text-[14px] lg:leading-[20px]">
        {title}
      </p>
      <p className="text-[11px] leading-[15px] font-normal text-[#64748b] lg:mb-1 lg:text-[12px] lg:leading-[16px]">
        {main}
      </p>
      <p className="hidden text-[12px] leading-[16px] font-normal text-[#64748b] lg:block">
        {additional}
      </p>
    </div>
  </label>
);
