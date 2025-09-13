interface TagChipProps {
  tag: string;
}

export default function TagChip({ tag }: TagChipProps) {
  return (
    <span 
      className="bg-accent text-accent-foreground px-2 py-1 rounded-md text-sm font-medium"
      data-testid={`tag-chip-${tag.toLowerCase().replace(/\s+/g, '-')}`}
    >
      {tag}
    </span>
  );
}
