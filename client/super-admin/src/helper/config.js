export const hostURL = "http://localhost:5173";
export const baseURL = "/api/v1";
export const baseURLFile = "/api/v1/get-file";
export const resolveFileUrl = (file) => {
  const value = typeof file === "string" ? file.trim() : "";

  if (!value) {
    return "/assets/images/icons/camera-two.svg";
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `${baseURLFile}/${encodeURIComponent(value)}`;
};

/*


src={`${baseURLFile}/${item?.category_img}`}

http://localhost:5173/all-products?category_id=10&brand_id=5&remark=sale&keyword=bag&per_page=20&page_no=2



*/
