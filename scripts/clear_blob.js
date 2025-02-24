// clearBlob.js
import { list, del } from "@vercel/blob";

const containerName = "cache/"; // Replace with your actual container name

async function clearContainer() {
  try {
    // List all blobs in the container
    const blobs = await list(containerName);
    if (!blobs || blobs.length === 0) {
      console.log(`No blobs found in container "${containerName}".`);
      return;
    }
    
    // Delete each blob in the container
    console.log('blobs', blobs);
    for (const blob of blobs.blobs) {
      console.log(`Deleting blob: ${blob.url}`);
      await del(blob.url);
    }
    console.log(`All blobs in container "${containerName}" have been cleared.`);
  } catch (error) {
    console.error("Error clearing container:", error);
  }
}

clearContainer();
