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
      'http://localhost:4000/api/image/upload',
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
