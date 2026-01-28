const DifficultyIndicator = ({ difficulty }: { difficulty: number }) => {
  let bgColor = "";
  switch (difficulty) {
    case 1:
      bgColor = "bg-green-500";
      break;
    case 2:
      bgColor = "bg-lime-500";
      break;
    case 3:
      bgColor = "bg-yellow-400";
      break;
    case 4:
      bgColor = "bg-orange-400";
      break;
    case 5:
      bgColor = "bg-red-500";
      break;
    default:
      bgColor = "bg-gray-400";
  }

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: difficulty }, (_, i) => (
        <span
          key={i}
          className={`aspect-square h-4.5 w-4.5 rounded-full ${bgColor}`}
        ></span>
      ))}
    </div>
  );
};

export default DifficultyIndicator;
