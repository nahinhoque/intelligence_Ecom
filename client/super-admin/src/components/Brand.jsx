import Paginate from "../helper/Paginate";
import { useNavigate, useSearchParams } from "react-router-dom";
import brandStore from "../store/brandStore";
import { useEffect, useState } from "react";
import { DeleteAlert, ErrorToast, IsEmpty } from "../helper/helper";
import Skeleton from "react-loading-skeleton";
import { resolveFileUrl } from "../helper/config";
import fileStore from "../store/fileStore";
const Brand = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const per_page = 6;
  const page_no = searchParams.get("page_no") || 1;

  let {
    createBrandRequest,
    createBrandLoading,
    allBrandRequest,
    allBrand,
    totalBrand,
    deleteBrandRequest,
    singleBrandRequest,

    updateBrandRequest,
  } = brandStore();

  let [data, setData] = useState({
    brand_name: "",
    brand_img: "",
  });
  const [editData, setEditData] = useState({
    brand_name: "",
    brand_img: "",
  });
  const [brandImageFile, setBrandImageFile] = useState(null);
  const [editImageFile, setEditImageFile] = useState(null);
  const { fileUploadRequest, fileUploadLoading } = fileStore();

  let brandSubmit = async () => {
    if (IsEmpty(data.brand_name)) {
      return ErrorToast("Brand name is required!");
    }

    let brandImageUrl = data.brand_img;
    if (brandImageFile) {
      const uploadedFile = await fileUploadRequest(brandImageFile);
      if (!uploadedFile?.secureUrl) {
        return;
      }

      brandImageUrl = uploadedFile.secureUrl;
      setData((current) => ({ ...current, brand_img: brandImageUrl }));
      setBrandImageFile(null);
    }

    if (!brandImageUrl) {
      return ErrorToast("Please choose a brand image to upload.");
    }

    const created = await createBrandRequest({
      ...data,
      brand_img: brandImageUrl,
    });
    if (!created) {
      return;
    }

    setData({ brand_name: "", brand_img: "" });
    setBrandImageFile(null);
    await allBrandRequest(per_page, page_no);
  };

  // all Brand
  useEffect(() => {
    (async () => {
      await allBrandRequest(per_page, page_no);
    })();
  }, [allBrandRequest, page_no]);

  //! pagination function
  const handelPageClick = async (event) => {
    let page_no = event.selected;
    await allBrandRequest(per_page, page_no + 1);

    navigate(`/brand?page_no=${page_no + 1}`);
  };

  // delete Brand
  let deleteBrand = async (_id) => {
    let res = await DeleteAlert(deleteBrandRequest, _id);
    if (res) {
      await allBrandRequest(per_page, page_no);
    }
  };

  // read single Brand
  let [_id, setId] = useState("");
  let readSingleBrand = async (_id) => {
    let res = await singleBrandRequest(_id);
    if (res) {
      setId(res?._id);
      setEditData({
        brand_name: res?.brand_name,
        brand_img: res?.brand_img,
      });
      setEditImageFile(null);
    }
  };

  // update Brand
  let updateBrand = async () => {
    const updateData = { brand_name: editData.brand_name };
    if (editImageFile) {
      const uploadedFile = await fileUploadRequest(editImageFile);
      if (!uploadedFile?.secureUrl) {
        return;
      }

      updateData.brand_img = uploadedFile.secureUrl;
      setEditData((current) => ({
        ...current,
        brand_img: uploadedFile.secureUrl,
      }));
      setEditImageFile(null);
    }

    let res = await updateBrandRequest(_id, updateData);
    if (res) {
      await allBrandRequest(per_page, page_no);
    }
  };

  return (
    <>
      {/* Cover Photo Start */}
      <div className='cover-photo  overflow-hidden'>
        <div className='avatar-upload p-5 mb-5'>
          <h2>Supper Admin</h2>
          <h5>Create Brand</h5>
        </div>
      </div>
      {/* Cover Photo End */}
      <div className='dashboard-body__content profile-content-wrapper z-index-1 position-relative mt--100 pt-2'>
        {/* Profile Content Start */}
        <div className='profile'>
          <div className='row gy-4'>
            <div className='col-12 '>
              <div className='dashboard-card'>
                <div className='profile-info-content'>
                  <div className='tab-content' id='pills-tabContent'>
                    <div className='tab-pane fade show active'>
                      <div>
                        <div className='row gy-4'>
                          <div className='col-md-6'>
                            <label className='form-label mb-2 font-18 font-heading fw-600'>
                              Brand name
                            </label>
                            <input
                              onChange={(e) =>
                                setData({
                                  ...data,
                                  brand_name: e.target.value,
                                })
                              }
                              type='text'
                              className='common-input border'
                            />
                          </div>
                          <div className='col-md-6'>
                            <label className='form-label mb-2 font-18 font-heading fw-600'>
                              Brand image
                            </label>
                            <input
                              onChange={(e) =>
                                setBrandImageFile(e.target.files?.[0] || null)
                              }
                              type='file'
                              accept='image/jpeg,image/png,image/webp,image/gif'
                              className='common-input border'
                            />
                            <small className='text-muted'>
                              The image uploads to Cloudinary when you create the brand.
                            </small>
                          </div>

                          <div className='col-sm-12 text-end'>
                            <button
                              onClick={brandSubmit}
                              disabled={fileUploadLoading || createBrandLoading}
                              className='btn btn-main btn-lg pill mt-4 '
                            >
                              {fileUploadLoading
                                ? "Uploading image..."
                                : createBrandLoading
                                ? "Creating..."
                                : "Create Brand"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className='col-12 '>
              <div className='card common-card border border-gray-five'>
                <div className='card-body'>
                  <div className='table-responsive'>
                    <table className='table text-body '>
                      <thead>
                        <tr>
                          <th>Image</th>
                          <th>Brand Name</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allBrand?.length < 1 && <p>No data found!</p>}
                        {allBrand === null ? (
                          <>
                            <>
                              {[...Array(4)].map(() => (
                                <tr>
                                  <td className='Skeleton'>
                                    <Skeleton count={1} />
                                  </td>
                                  <td className='Skeleton'>
                                    <Skeleton count={1} />
                                  </td>
                                  <td className='Skeleton'>
                                    <Skeleton count={1} />
                                  </td>
                                </tr>
                              ))}
                            </>
                          </>
                        ) : (
                          <>
                            {allBrand?.map((item, index) => (
                              <tr key={index}>
                                <td>
                                  <div className='img-100'>
                                    <img
                                      src={resolveFileUrl(item?.brand_img)}
                                      alt={`${item?.brand_name || "Brand"} logo`}
                                      onError={(event) => {
                                        event.currentTarget.onerror = null;
                                        event.currentTarget.src =
                                          "/assets/images/icons/camera-two.svg";
                                      }}
                                    />
                                  </div>
                                </td>
                                <td>{item?.brand_name}</td>
                                <td>
                                  <div className='d-flex justify-content-end gap-2'>
                                    <button
                                      onClick={() => readSingleBrand(item?._id)}
                                      className='btn btn-success'
                                      data-bs-toggle='modal'
                                      data-bs-target={`#exampleModal_${1}`}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => deleteBrand(item?._id)}
                                      className='btn btn-danger'
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </>
                        )}
                      </tbody>
                    </table>
                    <div className='flx-between justify-content-end gap-2'>
                      <nav aria-label='Page navigation example'>
                        <div>
                          {allBrand?.length > 1 && (
                            <Paginate
                              handelPageClick={handelPageClick}
                              page_no={page_no}
                              per_page={per_page}
                              totalCount={totalBrand}
                            />
                          )}
                        </div>
                      </nav>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Profile Content End */}
      </div>

      {/* Brand update section */}
      <>
        <div
          className='modal fade'
          id={`exampleModal_${1}`}
          tabIndex={-1}
          aria-labelledby='exampleModalLabel'
          aria-hidden='true'
        >
          <div className='modal-dialog'>
            <div className='modal-content'>
              <div className='modal-header'>
                <h6 className='modal-title fs-5' id='exampleModalLabel'>
                  Update Brand
                </h6>
                <button
                  type='button'
                  className='btn-close'
                  data-bs-dismiss='modal'
                  aria-label='Close'
                />
              </div>
              <div className='modal-body'>
                <div className='dashboard-card'>
                  <div className='profile-info-content'>
                    <div className='tab-content' id='pills-tabContent'>
                      <div className='tab-pane fade show active'>
                        <div>
                          <div className='row gy-4'>
                            <div className='col-md-6'>
                              <label className='form-label mb-2 font-18 font-heading fw-600'>
                                Brand name
                              </label>
                              <input
                                onChange={(e) =>
                                  setEditData({
                                    ...editData,
                                    brand_name: e.target.value,
                                  })
                                }
                                value={editData.brand_name}
                                type='text'
                                className='common-input border'
                              />
                            </div>
                            <div className='col-md-6'>
                              <label className='form-label mb-2 font-18 font-heading fw-600'>
                                Replace brand image
                              </label>
                              <input
                                onChange={(e) =>
                                  setEditImageFile(e.target.files?.[0] || null)
                                }
                                type='file'
                                accept='image/jpeg,image/png,image/webp,image/gif'
                                className='common-input border'
                              />
                              <small className='text-muted'>
                                Current image: {editData.brand_img}
                              </small>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className='modal-footer'>
                <button
                  type='button'
                  className='btn btn-secondary'
                  data-bs-dismiss='modal'
                >
                  Close
                </button>
                <button
                  onClick={() => updateBrand()}
                  type='button'
                  className='btn btn-primary'
                  data-bs-dismiss='modal'
                >
                  Update Brand
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    </>
  );
};

export default Brand;
