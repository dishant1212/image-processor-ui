import axios from 'axios';

export const handleUploadImage = async (body) => {
  try {
    const formData = new FormData();

    Object.entries(body).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        formData.append(key, value);
      }
    });

    const response = await axios.post(
      'https://image-processor-backend-ykpv.onrender.com/api/image/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return response.data;
  } catch (error) {
    console.log(error);
  }
};

export const handleDownloadImageZip = async (folder) => {
  try {
    const url = `https://image-processor-backend-ykpv.onrender.com/api/image/download?folder=${encodeURIComponent(
      folder
    )}`;
    const response = await axios.get(url, {
      responseType: 'blob', // <--- important
    });
    // response.data is a Blob when responseType is 'blob'
    return response.data;
  } catch (error) {
    console.error('download error', error);
    throw error;
  }
};
