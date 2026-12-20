import "./Pagination.css";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) => {
  return (
    <div className="pagination">
      <button
        disabled={currentPage < 2}
        onClick={() => onPageChange(currentPage - 1)}
      >
        Назад
      </button>
      <span>
        {" "}
        {currentPage} из {totalPages}{" "}
      </span>
      <button
        disabled={currentPage == totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Вперед
      </button>
    </div>
  );
};

export default Pagination;
