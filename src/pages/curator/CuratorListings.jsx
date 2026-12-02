import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import "./CuratorListings.css";

const categories = ["All Listings", "Land", "Properties", "Stays"];

const APPLICATION_KEY = "elanCuratorApplication";
const LISTINGS_KEY = "elanCuratorListings";
const UPDATE_REQUESTS_KEY = "elanListingUpdateRequests";
const REMOVAL_REQUESTS_KEY = "elanListingRemovalRequests";
const CURATOR_REGISTRY_KEY = "elanCurators";

// TEMPORARY PREVIEW IDENTITY — NOT A REAL CURATOR ID
const PREVIEW_OWNER_ID = "elan-preview-owner";

const MAX_PHOTOS = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// INDEXEDDB SETTINGS
const DB_NAME = "ElanHomesCuratorDB";
const DB_VERSION = 1;
const LISTINGS_STORE = "listings";
const LISTINGS_RECORD_KEY = "allListings";

const initialCreateForm = {
  category: "",
  title: "",
  location: "",
  price: "",
  description: "",

  // PROPERTY DETAILS
  propertyType: "",
  bedrooms: "",
  bathrooms: "",
  floorArea: "",
  propertyAmenities: "",

  // STAY DETAILS
  accommodationType: "",
  maxGuests: "",
  stayBedrooms: "",
  stayBathrooms: "",
  stayAmenities: "",

  // LAND DETAILS
  landType: "",
  plotSize: "",
  titleDeed: "",
  accessRoad: "",
  water: "",
  electricity: "",
};

// READ LOCAL STORAGE SAFELY
const readStorage = (key) => {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// OPEN INDEXEDDB
const openListingsDB = () =>
  new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is not supported by this browser."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(LISTINGS_STORE)) {
        db.createObjectStore(LISTINGS_STORE, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

// GET ALL LISTINGS AND MIGRATE OLD RECORDS IF NECESSARY
const getAllListings = async () => {
  const db = await openListingsDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(LISTINGS_STORE, "readwrite");
    const store = transaction.objectStore(LISTINGS_STORE);
    const request = store.get(LISTINGS_RECORD_KEY);

    let records = [];

    request.onsuccess = () => {
      if (request.result) {
        records = request.result.records || [];
      } else {
        records = readStorage(LISTINGS_KEY);

        store.put({
          key: LISTINGS_RECORD_KEY,
          records,
        });
      }
    };

    request.onerror = () => {
      reject(request.error);
    };

    transaction.oncomplete = () => {
      db.close();
      resolve(records);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

// SAVE ALL LISTINGS IN INDEXEDDB
const saveAllListings = async (records) => {
  const db = await openListingsDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(LISTINGS_STORE, "readwrite");

    transaction.objectStore(LISTINGS_STORE).put({
      key: LISTINGS_RECORD_KEY,
      records,
    });

    transaction.oncomplete = () => {
      db.close();

      window.dispatchEvent(new Event("elanCuratorListingsUpdated"));

      resolve(true);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

// GET CURRENT CURATOR OR TEMPORARY PREVIEW IDENTITY
const getCurrentCurator = () => {
  try {
    const saved = localStorage.getItem(APPLICATION_KEY);
    const application = saved ? JSON.parse(saved) : null;

    const profile = application?.profile || {};

    return {
      curatorId:
        application?.curatorId || profile.curatorId || PREVIEW_OWNER_ID,

      curatorName:
        application?.curatorName ||
        profile.curatorName ||
        `${profile.firstName || ""} ${profile.lastName || ""}`.trim() ||
        "Preview Curator",
    };
  } catch {
    return {
      curatorId: PREVIEW_OWNER_ID,
      curatorName: "Preview Curator",
    };
  }
};

// ONLY RETURN LISTINGS BELONGING TO THIS CURATOR
const readOwnedRecords = (key, curatorId) => {
  return readStorage(key).filter(
    (record) => String(record.curatorId || "") === String(curatorId),
  );
};

// GET THIS CURATOR'S COMPANY LISTING REVIEW HISTORY
const getCuratorListingReviews = (curatorId) => {
  const curators = readStorage(CURATOR_REGISTRY_KEY);

  const curator = curators.find(
    (item) => String(item.curatorId) === String(curatorId),
  );

  return Array.isArray(curator?.listingReviews) ? curator.listingReviews : [];
};
// CONNECT COMPANY REVIEW DETAILS TO EACH LISTING
const attachReviewDetails = (records, curatorId) => {
  const reviewHistory = getCuratorListingReviews(curatorId);

  return records
    .filter((listing) => String(listing.curatorId || "") === String(curatorId))
    .map((listing) => {
      const registryReview = reviewHistory.find(
        (review) => String(review.listingId) === String(listing.id),
      );

      const listingDecision = String(
        listing.approvalStatus || "",
      ).toLowerCase();

      const registryDecision = String(
        registryReview?.decision || "",
      ).toLowerCase();

      const finalDecision = ["approved", "rejected"].includes(registryDecision)
        ? registryDecision
        : ["approved", "rejected"].includes(listingDecision)
          ? listingDecision
          : listing.approvalStatus || registryReview?.decision || "";

      return {
        ...listing,

        reviewNote:
          listing.reviewNote ||
          listing.reviewComment ||
          registryReview?.reviewNote ||
          "",

        reviewedBy: listing.reviewedBy || registryReview?.reviewedBy || "",

        reviewedAt: listing.reviewedAt || registryReview?.reviewedAt || "",

        approvalStatus: finalDecision,
      };
    });
};

// COMPRESS IMAGE BEFORE SAVING
const compressImage = (file) =>
  new Promise((resolve, reject) => {
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const maxDimension = 1200;

      const scale = Math.min(
        1,
        maxDimension / Math.max(image.width, image.height),
      );

      const canvas = document.createElement("canvas");

      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);

      const context = canvas.getContext("2d");

      if (!context) {
        URL.revokeObjectURL(imageUrl);
        reject(new Error("Unable to process this photograph."));
        return;
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const compressedImage = canvas.toDataURL("image/jpeg", 0.68);

      URL.revokeObjectURL(imageUrl);
      resolve(compressedImage);
    };

    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("One of the selected photographs could not be read."));
    };

    image.src = imageUrl;
  });

function CuratorListings() {
  const [currentCurator] = useState(() => getCurrentCurator());

  const curatorId = currentCurator.curatorId;
  const curatorName = currentCurator.curatorName;

  const [activeCategory, setActiveCategory] = useState("All Listings");

  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);

  const [updateRequests, setUpdateRequests] = useState(() =>
    readOwnedRecords(UPDATE_REQUESTS_KEY, curatorId),
  );

  const [removalRequests, setRemovalRequests] = useState(() =>
    readOwnedRecords(REMOVAL_REQUESTS_KEY, curatorId),
  );

  const [selectedListing, setSelectedListing] = useState(null);
  const [modalType, setModalType] = useState("");

  const [createForm, setCreateForm] = useState(initialCreateForm);
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState("");
  const [processingPhotos, setProcessingPhotos] = useState(false);

  // EDIT PHOTOGRAPHS
  const [editPhotos, setEditPhotos] = useState([]);
  const [editPhotoError, setEditPhotoError] = useState("");
  const [processingEditPhotos, setProcessingEditPhotos] = useState(false);

  const [editForm, setEditForm] = useState({
    title: "",
    location: "",
    price: "",
    description: "",
  });

  const [removalReason, setRemovalReason] = useState("");
  const [removalNote, setRemovalNote] = useState("");
  const [message, setMessage] = useState("");

  // LOAD AND REFRESH LISTINGS FROM INDEXEDDB
  useEffect(() => {
    document.title = "My Listings | ÉLAN HOMES";

    let isMounted = true;

    const loadListings = async () => {
      try {
        const allListings = await getAllListings();

        if (isMounted) {
          setListings(attachReviewDetails(allListings, curatorId));

          setLoadingListings(false);
        }
      } catch (error) {
        console.error("Unable to load curator listings:", error);

        if (isMounted) {
          setMessage("Unable to load your listings. Please refresh the page.");
          setLoadingListings(false);
        }
      }
    };

    loadListings();

    // Listen for company review decisions and listing changes.
    window.addEventListener("elanCuratorListingsUpdated", loadListings);
    window.addEventListener("focus", loadListings);

    return () => {
      isMounted = false;

      window.removeEventListener("elanCuratorListingsUpdated", loadListings);
      window.removeEventListener("focus", loadListings);
    };
  }, [curatorId]);

  // FILTER LISTINGS
  const filteredListings =
    activeCategory === "All Listings"
      ? listings
      : listings.filter(
          (listing) =>
            String(listing.category || "").toLowerCase() ===
            activeCategory.toLowerCase(),
        );

  // OVERVIEW COUNTS
  const activeListings = listings.filter(
    (item) => item.status === "Active",
  ).length;

  const pendingListings = listings.filter((item) =>
    ["Under Review", "Pending Verification"].includes(item.status),
  ).length;

  // HANDLE CATEGORY FORM CHANGES
  const handleCreateChange = (event) => {
    const { name, value } = event.target;

    setCreateForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SELECT AND COMPRESS NEW LISTING PHOTOS
  const handlePhotoChange = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    setPhotoError("");

    if (photos.length + selectedFiles.length > MAX_PHOTOS) {
      setPhotoError(`You can upload a maximum of ${MAX_PHOTOS} photographs.`);
      event.target.value = "";
      return;
    }

    const validFiles = [];

    for (const file of selectedFiles) {
      if (!file.type.startsWith("image/")) {
        setPhotoError("Please select image files only.");
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setPhotoError(
          `${file.name} is larger than 5MB. Please choose a smaller image.`,
        );
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      event.target.value = "";
      return;
    }

    setProcessingPhotos(true);

    try {
      const compressedPhotos = await Promise.all(
        validFiles.map(async (file) => ({
          name: file.name,
          src: await compressImage(file),
        })),
      );

      setPhotos((previous) => [...previous, ...compressedPhotos]);
    } catch (error) {
      setPhotoError(
        error.message || "Unable to process the selected photographs.",
      );
    } finally {
      setProcessingPhotos(false);
      event.target.value = "";
    }
  };

  // REMOVE SELECTED NEW LISTING PHOTO
  const removePhoto = (index) => {
    setPhotos((previous) =>
      previous.filter((_, photoIndex) => photoIndex !== index),
    );
  };

  // SELECT AND COMPRESS PHOTOS FOR AN EDIT REQUEST
  const handleEditPhotoChange = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    setEditPhotoError("");

    if (editPhotos.length + selectedFiles.length > MAX_PHOTOS) {
      setEditPhotoError(
        `A listing can contain a maximum of ${MAX_PHOTOS} photographs.`,
      );
      event.target.value = "";
      return;
    }

    const validFiles = [];

    for (const file of selectedFiles) {
      if (!file.type.startsWith("image/")) {
        setEditPhotoError("Please select image files only.");
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setEditPhotoError(
          `${file.name} is larger than 5MB. Please choose a smaller image.`,
        );
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      event.target.value = "";
      return;
    }

    setProcessingEditPhotos(true);

    try {
      const compressedPhotos = await Promise.all(
        validFiles.map(async (file) => ({
          name: file.name,
          src: await compressImage(file),
        })),
      );

      setEditPhotos((previous) => [...previous, ...compressedPhotos]);
    } catch (error) {
      setEditPhotoError(
        error.message || "Unable to process the selected photographs.",
      );
    } finally {
      setProcessingEditPhotos(false);
      event.target.value = "";
    }
  };

  // REMOVE PHOTO FROM EDIT REQUEST
  const removeEditPhoto = (index) => {
    setEditPhotos((previous) =>
      previous.filter((_, photoIndex) => photoIndex !== index),
    );
  };

  // OPEN NEW LISTING FORM
  const openCreateModal = () => {
    setCreateForm(initialCreateForm);
    setPhotos([]);
    setPhotoError("");
    setMessage("");
    setSelectedListing(null);
    setModalType("create");
  };

  // SUBMIT NEW LISTING
  const submitNewListing = async (event) => {
    event.preventDefault();

    if (processingPhotos) {
      setMessage("Please wait while your photographs are processed.");
      return;
    }

    if (photos.length === 0) {
      setPhotoError("Please upload at least one listing photograph.");
      return;
    }

    if (photos.length > MAX_PHOTOS) {
      setPhotoError(`A maximum of ${MAX_PHOTOS} photographs is allowed.`);
      return;
    }

    const commonDetails = {
      category: createForm.category,
      title: createForm.title.trim(),
      location: createForm.location.trim(),
      price: Number(createForm.price),
      description: createForm.description.trim(),
    };

    if (
      !commonDetails.category ||
      !commonDetails.title ||
      !commonDetails.location ||
      !Number.isFinite(commonDetails.price) ||
      commonDetails.price <= 0 ||
      !commonDetails.description
    ) {
      setMessage("Please complete all required listing details.");
      return;
    }

    let categoryDetails = {};

    // PROPERTY DETAILS
    if (createForm.category === "Properties") {
      if (
        !createForm.propertyType ||
        !createForm.bedrooms ||
        !createForm.bathrooms ||
        !createForm.floorArea.trim()
      ) {
        setMessage("Please complete all property details.");
        return;
      }

      categoryDetails = {
        propertyType: createForm.propertyType,
        type: createForm.propertyType,
        bedrooms: Number(createForm.bedrooms),
        bathrooms: Number(createForm.bathrooms),
        floorArea: createForm.floorArea.trim(),
        area: createForm.floorArea.trim(),
        amenities: createForm.propertyAmenities
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };
    }

    // STAY DETAILS
    if (createForm.category === "Stays") {
      if (
        !createForm.accommodationType ||
        !createForm.maxGuests ||
        !createForm.stayBedrooms ||
        !createForm.stayBathrooms
      ) {
        setMessage("Please complete all accommodation details.");
        return;
      }

      categoryDetails = {
        accommodationType: createForm.accommodationType,
        type: createForm.accommodationType,
        maxGuests: Number(createForm.maxGuests),
        guests: Number(createForm.maxGuests),
        bedrooms: Number(createForm.stayBedrooms),
        bathrooms: Number(createForm.stayBathrooms),
        amenities: createForm.stayAmenities
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        priceUnit: "per night",
      };
    }

    // LAND DETAILS
    if (createForm.category === "Land") {
      if (
        !createForm.landType ||
        !createForm.plotSize.trim() ||
        !createForm.titleDeed ||
        !createForm.accessRoad
      ) {
        setMessage("Please complete all land details.");
        return;
      }

      categoryDetails = {
        landType: createForm.landType,
        type: createForm.landType,
        plotSize: createForm.plotSize.trim(),
        size: createForm.plotSize.trim(),
        titleDeed: createForm.titleDeed,
        accessRoad: createForm.accessRoad,
        water: createForm.water || "Not specified",
        electricity: createForm.electricity || "Not specified",
      };
    }

    const newListing = {
      id: `EL-LST-${crypto.randomUUID()}`,

      ...commonDetails,
      ...categoryDetails,

      photos: photos.map((photo) => photo.src),
      image: photos[0]?.src || "",

      // TEMPORARY PREVIEW OWNERSHIP
      curatorId,
      curatorName,
      curatorAssigned: false,
      previewListing: true,

      status: "Pending Verification",
      approvalStatus: "pending",
      availabilityStatus: "available",

      createdAt: new Date().toISOString(),
    };

    try {
      const allListings = await getAllListings();

      const updatedListings = [newListing, ...allListings];

      await saveAllListings(updatedListings);

      setListings((previous) => [newListing, ...previous]);

      setCreateForm(initialCreateForm);
      setPhotos([]);
      setPhotoError("");

      setMessage(
        "Your listing and photographs have been saved in preview mode. The listing is awaiting review and is not publicly published.",
      );

      setModalType("success");
    } catch (error) {
      console.error("Unable to save listing:", error);

      setMessage(
        "Unable to save your listing. Your browser may have reached its available storage limit. Please try fewer or smaller photographs.",
      );
    }
  };

  // SAVE UPDATE REQUESTS
  const saveUpdateRequests = (requests) => {
    try {
      const allRequests = readStorage(UPDATE_REQUESTS_KEY);

      const otherCuratorRequests = allRequests.filter(
        (request) => String(request.curatorId || "") !== String(curatorId),
      );

      localStorage.setItem(
        UPDATE_REQUESTS_KEY,
        JSON.stringify([...requests, ...otherCuratorRequests]),
      );

      setUpdateRequests(requests);
      return true;
    } catch {
      setMessage("Unable to save your request. Please try again.");
      return false;
    }
  };

  // SAVE REMOVAL REQUESTS
  const saveRemovalRequests = (requests) => {
    try {
      const allRequests = readStorage(REMOVAL_REQUESTS_KEY);

      const otherCuratorRequests = allRequests.filter(
        (request) => String(request.curatorId || "") !== String(curatorId),
      );

      localStorage.setItem(
        REMOVAL_REQUESTS_KEY,
        JSON.stringify([...requests, ...otherCuratorRequests]),
      );

      setRemovalRequests(requests);
      return true;
    } catch {
      setMessage("Unable to save your request. Please try again.");
      return false;
    }
  };

  // CHECK PENDING REQUESTS
  const hasPendingUpdate = (listingId) =>
    updateRequests.some(
      (request) =>
        String(request.listingId) === String(listingId) &&
        request.status === "Pending Verification",
    );

  const hasPendingRemoval = (listingId) =>
    removalRequests.some(
      (request) =>
        String(request.listingId) === String(listingId) &&
        ["Removal Requested", "Removal Under Review"].includes(request.status),
    );

  // VERIFY LISTING OWNERSHIP
  const ownsSelectedListing = () => {
    if (!selectedListing) return false;

    return String(selectedListing.curatorId || "") === String(curatorId);
  };

  // OPEN EDIT MODAL
  const openEditModal = (listing) => {
    if (String(listing.curatorId || "") !== String(curatorId)) {
      setMessage("You are not authorised to manage this listing.");
      return;
    }

    setSelectedListing(listing);

    setEditForm({
      title: listing.title || "",
      location: listing.location || "",
      price: listing.price ?? "",
      description: listing.description || "",
    });

    const existingPhotos = listing.photos?.length
      ? listing.photos
      : listing.images?.length
        ? listing.images
        : listing.image
          ? [listing.image]
          : [];

    setEditPhotos(
      existingPhotos
        .filter(Boolean)
        .slice(0, MAX_PHOTOS)
        .map((photo, index) => ({
          name: `Existing photograph ${index + 1}`,
          src: photo,
        })),
    );

    setEditPhotoError("");
    setProcessingEditPhotos(false);
    setMessage("");
    setModalType("edit");
  };

  // OPEN REMOVAL MODAL
  const openRemovalModal = (listing) => {
    if (String(listing.curatorId || "") !== String(curatorId)) {
      setMessage("You are not authorised to manage this listing.");
      return;
    }

    setSelectedListing(listing);
    setRemovalReason("");
    setRemovalNote("");
    setMessage("");
    setModalType("remove");
  };

  // CLOSE MODAL
  const closeModal = () => {
    setSelectedListing(null);
    setModalType("");
    setMessage("");
    setEditPhotos([]);
    setEditPhotoError("");
    setProcessingEditPhotos(false);
    setPhotos([]);
    setPhotoError("");
    setProcessingPhotos(false);
  };

  // EDIT FORM CHANGES
  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SUBMIT UPDATE REQUEST
  const submitUpdateRequest = (event) => {
    event.preventDefault();

    if (!ownsSelectedListing()) {
      setMessage("You are not authorised to update this listing.");
      return;
    }

    if (processingEditPhotos) {
      setMessage("Please wait while your photographs are processed.");
      return;
    }

    if (editPhotos.length === 0) {
      setMessage("Please keep at least one listing photograph.");
      return;
    }

    if (editPhotos.length > MAX_PHOTOS) {
      setMessage(`A maximum of ${MAX_PHOTOS} photographs is allowed.`);
      return;
    }

    if (
      !editForm.title.trim() ||
      !editForm.location.trim() ||
      !Number.isFinite(Number(editForm.price)) ||
      Number(editForm.price) <= 0
    ) {
      setMessage("Please enter a valid title, location and price.");
      return;
    }

    if (hasPendingUpdate(selectedListing.id)) {
      setMessage(
        "An update request for this listing is already awaiting verification.",
      );
      return;
    }

    if (hasPendingRemoval(selectedListing.id)) {
      setMessage("This listing already has a removal request under review.");
      return;
    }

    const request = {
      id: `LUR-${crypto.randomUUID()}`,
      listingId: selectedListing.id,
      listingTitle: selectedListing.title,
      category: selectedListing.category,
      curatorId,
      curatorName,
      requestedChanges: {
        ...editForm,
        price: Number(editForm.price),
        photos: editPhotos.map((photo) => photo.src),
        image: editPhotos[0]?.src || "",
      },
      status: "Pending Verification",
      submittedAt: new Date().toISOString(),
    };

    if (!saveUpdateRequests([request, ...updateRequests])) return;

    setMessage(
      "Your update request, including your revised photographs, has been saved for ÉLAN HOMES verification.",
    );

    setModalType("success");
  };

  // SUBMIT REMOVAL REQUEST
  const submitRemovalRequest = (event) => {
    event.preventDefault();

    if (!ownsSelectedListing()) {
      setMessage("You are not authorised to remove this listing.");
      return;
    }

    if (!removalReason) return;

    if (hasPendingRemoval(selectedListing.id)) {
      setMessage("A removal request is already being reviewed.");
      return;
    }

    if (hasPendingUpdate(selectedListing.id)) {
      setMessage(
        "This listing already has an update request awaiting verification.",
      );
      return;
    }

    const request = {
      id: `LRR-${crypto.randomUUID()}`,
      listingId: selectedListing.id,
      listingTitle: selectedListing.title,
      category: selectedListing.category,
      curatorId,
      curatorName,
      reason: removalReason,
      additionalNote: removalNote.trim(),
      status: "Removal Requested",
      submittedAt: new Date().toISOString(),
    };

    if (!saveRemovalRequests([request, ...removalRequests])) return;

    setMessage("Your removal request has been saved for ÉLAN HOMES review.");

    setModalType("success");
  };

  return (
    <main className="curator-listings-page">
      <SEO
        title="My Listings | ÉLAN HOMES"
        description="Manage your land, property and accommodation listings on ÉLAN HOMES."
        noindex={true}
      />

      <header className="curator-listings-header">
        <Link to="/curator" className="curator-listings-back">
          ← Back to Dashboard
        </Link>

        <span>CURATOR WORKSPACE</span>
        <h1>My Listings</h1>

        <p>
          Organise and monitor your Land, Properties and Stays listings in one
          place.
        </p>
      </header>

      <section className="curator-listings-container">
        <div className="curator-listings-notice">
          <strong>Temporary Preview Mode</strong>
          <p>
            You can create and manage test listings without a Curator ID.
            Curator identification and account verification will be restored
            before the official launch.
          </p>
        </div>

        <div className="curator-listings-notice">
          <strong>Listing management and verification</strong>
          <p>
            New listings, photographs and requested changes must be reviewed and
            approved by ÉLAN HOMES before publication.
          </p>
        </div>

        <div className="curator-listings-overview">
          <div>
            <span>Total Listings</span>
            <strong>{listings.length}</strong>
          </div>

          <div>
            <span>Active Listings</span>
            <strong>{activeListings}</strong>
          </div>

          <div>
            <span>Under Review</span>
            <strong>{pendingListings}</strong>
          </div>
        </div>

        {/* LISTING DIRECTORY */}
        <section className="curator-listings-section">
          <div className="curator-listings-heading">
            <div>
              <span>YOUR PORTFOLIO</span>
              <h2>Listing Directory</h2>
            </div>

            <button
              type="button"
              className="curator-modal-submit"
              onClick={openCreateModal}
              disabled={loadingListings}
            >
              + ADD NEW LISTING
            </button>
          </div>

          <div className="curator-listings-filters">
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={activeCategory === category ? "active" : ""}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {loadingListings ? (
            <div className="curator-listings-empty">
              <h3>Loading your listings...</h3>
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="curator-listings-empty">
              <span className="curator-listings-empty-icon">⌂</span>
              <h3>No listings available yet</h3>
              <p>
                Your{" "}
                {activeCategory === "All Listings"
                  ? "listings"
                  : activeCategory.toLowerCase() + " listings"}{" "}
                will appear here once submitted.
              </p>
            </div>
          ) : (
            <div className="curator-listings-grid">
              {filteredListings.map((listing) => {
                const updatePending = hasPendingUpdate(listing.id);
                const removalPending = hasPendingRemoval(listing.id);

                const listingPhotos = listing.photos?.length
                  ? listing.photos
                  : listing.images?.length
                    ? listing.images
                    : listing.image
                      ? [listing.image]
                      : [];

                return (
                  <article className="curator-listing-card" key={listing.id}>
                    {listing.image && (
                      <img
                        src={listing.image}
                        alt={listing.title}
                        className="curator-listing-photo"
                      />
                    )}

                    <div className="curator-listing-card-top">
                      <span className="curator-listing-category">
                        {listing.category}
                      </span>

                      <span className="curator-listing-status">
                        {listing.status || "Unspecified"}
                      </span>
                    </div>

                    <h3>{listing.title}</h3>
                    <p>{listing.location}</p>

                    <strong>
                      {listing.category === "Stays"
                        ? `KSh ${Number(
                            listing.price,
                          ).toLocaleString()} / night`
                        : `KSh ${Number(listing.price).toLocaleString()}`}
                    </strong>

                    <p>
                      <small>
                        {listing.previewListing
                          ? "Temporary Preview Listing"
                          : `Curator: ${listing.curatorName || "Registered Curator"}`}
                      </small>
                    </p>

                    {listingPhotos.length > 0 && (
                      <p>
                        <small>
                          {listingPhotos.length} photographs attached
                        </small>
                      </p>
                    )}

                    {updatePending && (
                      <p className="curator-listing-pending">
                        Update Pending Verification
                      </p>
                    )}

                    {removalPending && (
                      <p className="curator-listing-pending">
                        Removal Request Under Review
                      </p>
                    )}

                    <div className="curator-listing-actions">
                      <button
                        type="button"
                        onClick={() => openEditModal(listing)}
                        disabled={updatePending || removalPending}
                      >
                        Edit Listing
                      </button>

                      <button
                        type="button"
                        className="curator-listing-remove-button"
                        onClick={() => openRemovalModal(listing)}
                        disabled={removalPending || updatePending}
                      >
                        Request Removal
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* REQUEST HISTORY */}
        <section className="curator-listings-requests">
          <div className="curator-listings-heading">
            <div>
              <span>MANAGEMENT ACTIVITY</span>
              <h2>Your Requests</h2>
            </div>
          </div>

          {updateRequests.length === 0 && removalRequests.length === 0 ? (
            <p className="curator-listings-no-requests">
              You have not submitted any listing changes or removal requests.
            </p>
          ) : (
            <div className="curator-listings-request-list">
              {[
                ...updateRequests.map((request) => ({
                  ...request,
                  requestType: "Listing Update",
                })),
                ...removalRequests.map((request) => ({
                  ...request,
                  requestType: "Removal Request",
                })),
              ]
                .sort(
                  (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt),
                )
                .map((request) => (
                  <article
                    className="curator-listings-request"
                    key={request.id}
                  >
                    <div>
                      <span>{request.requestType}</span>
                      <h3>{request.listingTitle}</h3>
                      <small>Reference: {request.id}</small>
                      <small>
                        {request.curatorId === PREVIEW_OWNER_ID
                          ? "Temporary Preview"
                          : `Curator ID: ${request.curatorId}`}
                      </small>
                    </div>

                    <div>
                      <strong>{request.status}</strong>
                      <small>
                        {new Date(request.submittedAt).toLocaleDateString()}
                      </small>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </section>

        <div className="curator-listings-footer">
          <h3>Need assistance?</h3>

          <p>
            Contact the ÉLAN HOMES team if you need help with your listing,
            changes or removal request.
          </p>

          <Link to="/contact">Contact ÉLAN HOMES →</Link>
        </div>

        <p className="curator-listings-demo">
          Temporary demonstration mode: your listings and photographs are stored
          in this browser using IndexedDB. They are not uploaded to a permanent
          server or transmitted to ÉLAN HOMES. Update and removal requests
          remain in local browser storage. Curator identification, permanent
          cloud image storage, server-side verification and account
          synchronisation will be introduced before launch.
        </p>
      </section>

      {/* NEW LISTING MODAL */}
      {modalType === "create" && (
        <div className="curator-listing-modal-overlay">
          <div className="curator-listing-modal">
            <button
              type="button"
              className="curator-listing-modal-close"
              onClick={closeModal}
              aria-label="Close"
            >
              ×
            </button>

            <span className="curator-modal-eyebrow">CURATOR SUBMISSION</span>

            <h2>Submit a New Listing</h2>

            <p>
              Complete the details and attach photographs. You can submit test
              listings in temporary preview mode without a Curator ID.
            </p>

            <form onSubmit={submitNewListing}>
              <label htmlFor="new-listing-category">Listing Category</label>

              <select
                id="new-listing-category"
                name="category"
                value={createForm.category}
                onChange={handleCreateChange}
                required
              >
                <option value="">Choose a category</option>
                <option value="Land">Land</option>
                <option value="Properties">Properties — for sale</option>
                <option value="Stays">Stays — BNBs and short stays</option>
              </select>

              <label htmlFor="new-listing-title">Listing Title</label>

              <input
                id="new-listing-title"
                name="title"
                value={createForm.title}
                onChange={handleCreateChange}
                placeholder="e.g. Modern Family Villa"
                required
              />

              <label htmlFor="new-listing-location">Location</label>

              <input
                id="new-listing-location"
                name="location"
                value={createForm.location}
                onChange={handleCreateChange}
                placeholder="e.g. Karen, Nairobi"
                required
              />

              <label htmlFor="new-listing-price">
                {createForm.category === "Stays"
                  ? "Nightly Rate (KSh)"
                  : "Asking Price (KSh)"}
              </label>

              <input
                id="new-listing-price"
                name="price"
                type="number"
                min="1"
                value={createForm.price}
                onChange={handleCreateChange}
                placeholder="Enter amount in KSh"
                required
              />

              {/* PROPERTY FIELDS */}
              {createForm.category === "Properties" && (
                <>
                  <div className="curator-form-divider">
                    <h3>Property Details</h3>
                    <p>Information about the property being sold.</p>
                  </div>

                  <label htmlFor="property-type">Property Type</label>

                  <select
                    id="property-type"
                    name="propertyType"
                    value={createForm.propertyType}
                    onChange={handleCreateChange}
                    required
                  >
                    <option value="">Choose property type</option>
                    <option value="Villa">Villa</option>
                    <option value="House">House</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Townhouse">Townhouse</option>
                    <option value="Maisonette">Maisonette</option>
                    <option value="Penthouse">Penthouse</option>
                    <option value="Cottage">Cottage</option>
                    <option value="Other">Other</option>
                  </select>

                  <label htmlFor="property-bedrooms">Bedrooms</label>

                  <input
                    id="property-bedrooms"
                    name="bedrooms"
                    type="number"
                    min="0"
                    value={createForm.bedrooms}
                    onChange={handleCreateChange}
                    required
                  />

                  <label htmlFor="property-bathrooms">Bathrooms</label>

                  <input
                    id="property-bathrooms"
                    name="bathrooms"
                    type="number"
                    min="0"
                    value={createForm.bathrooms}
                    onChange={handleCreateChange}
                    required
                  />

                  <label htmlFor="property-floor-area">Floor Area</label>

                  <input
                    id="property-floor-area"
                    name="floorArea"
                    value={createForm.floorArea}
                    onChange={handleCreateChange}
                    placeholder="e.g. 450 sqm"
                    required
                  />

                  <label htmlFor="property-amenities">Amenities</label>

                  <textarea
                    id="property-amenities"
                    name="propertyAmenities"
                    value={createForm.propertyAmenities}
                    onChange={handleCreateChange}
                    placeholder="e.g. Swimming pool, garden, parking, security"
                    rows={3}
                  />
                </>
              )}

              {/* STAY FIELDS */}
              {createForm.category === "Stays" && (
                <>
                  <div className="curator-form-divider">
                    <h3>Accommodation Details</h3>
                    <p>Information about the BNB or short stay.</p>
                  </div>

                  <label htmlFor="accommodation-type">Accommodation Type</label>

                  <select
                    id="accommodation-type"
                    name="accommodationType"
                    value={createForm.accommodationType}
                    onChange={handleCreateChange}
                    required
                  >
                    <option value="">Choose accommodation type</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Studio">Studio</option>
                    <option value="Villa">Villa</option>
                    <option value="Cottage">Cottage</option>
                    <option value="Private Room">Private Room</option>
                    <option value="Holiday Home">Holiday Home</option>
                    <option value="Other">Other</option>
                  </select>

                  <label htmlFor="stay-guests">Maximum Guests</label>

                  <input
                    id="stay-guests"
                    name="maxGuests"
                    type="number"
                    min="1"
                    value={createForm.maxGuests}
                    onChange={handleCreateChange}
                    required
                  />

                  <label htmlFor="stay-bedrooms">Bedrooms</label>

                  <input
                    id="stay-bedrooms"
                    name="stayBedrooms"
                    type="number"
                    min="0"
                    value={createForm.stayBedrooms}
                    onChange={handleCreateChange}
                    required
                  />

                  <label htmlFor="stay-bathrooms">Bathrooms</label>

                  <input
                    id="stay-bathrooms"
                    name="stayBathrooms"
                    type="number"
                    min="0"
                    value={createForm.stayBathrooms}
                    onChange={handleCreateChange}
                    required
                  />

                  <label htmlFor="stay-amenities">Stay Features</label>

                  <textarea
                    id="stay-amenities"
                    name="stayAmenities"
                    value={createForm.stayAmenities}
                    onChange={handleCreateChange}
                    placeholder="e.g. Wi-Fi, kitchen, parking, swimming pool"
                    rows={3}
                  />
                </>
              )}

              {/* LAND FIELDS */}
              {createForm.category === "Land" && (
                <>
                  <div className="curator-form-divider">
                    <h3>Land Details</h3>
                    <p>Information about the land being offered for sale.</p>
                  </div>

                  <label htmlFor="land-type">Land Type</label>

                  <select
                    id="land-type"
                    name="landType"
                    value={createForm.landType}
                    onChange={handleCreateChange}
                    required
                  >
                    <option value="">Choose land type</option>
                    <option value="Residential">Residential</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Agricultural">Agricultural</option>
                    <option value="Mixed Use">Mixed Use</option>
                    <option value="Industrial">Industrial</option>
                  </select>

                  <label htmlFor="land-size">Plot Size</label>

                  <input
                    id="land-size"
                    name="plotSize"
                    value={createForm.plotSize}
                    onChange={handleCreateChange}
                    placeholder="e.g. 50 × 100 ft or 1 acre"
                    required
                  />

                  <label htmlFor="land-title-deed">Title Deed Status</label>

                  <select
                    id="land-title-deed"
                    name="titleDeed"
                    value={createForm.titleDeed}
                    onChange={handleCreateChange}
                    required
                  >
                    <option value="">Select status</option>
                    <option value="Available">Available</option>
                    <option value="Under Processing">Under Processing</option>
                    <option value="Not Available">Not Available</option>
                  </select>

                  <label htmlFor="land-access-road">Access Road</label>

                  <select
                    id="land-access-road"
                    name="accessRoad"
                    value={createForm.accessRoad}
                    onChange={handleCreateChange}
                    required
                  >
                    <option value="">Select access</option>
                    <option value="Available">Available</option>
                    <option value="Not Available">Not Available</option>
                  </select>

                  <label htmlFor="land-water">Water Availability</label>

                  <select
                    id="land-water"
                    name="water"
                    value={createForm.water}
                    onChange={handleCreateChange}
                  >
                    <option value="">Select status</option>
                    <option value="Available">Available</option>
                    <option value="Not Available">Not Available</option>
                    <option value="Nearby">Nearby</option>
                  </select>

                  <label htmlFor="land-electricity">
                    Electricity Availability
                  </label>

                  <select
                    id="land-electricity"
                    name="electricity"
                    value={createForm.electricity}
                    onChange={handleCreateChange}
                  >
                    <option value="">Select status</option>
                    <option value="Available">Available</option>
                    <option value="Not Available">Not Available</option>
                    <option value="Nearby">Nearby</option>
                  </select>
                </>
              )}

              {/* DESCRIPTION */}
              <div className="curator-form-divider">
                <h3>Listing Description</h3>
              </div>

              <label htmlFor="new-listing-description">Full Description</label>

              <textarea
                id="new-listing-description"
                name="description"
                value={createForm.description}
                onChange={handleCreateChange}
                rows={5}
                placeholder="Describe the property, land or accommodation in detail..."
                required
              />

              {/* NEW LISTING PHOTO UPLOAD */}
              <div className="curator-form-divider">
                <h3>Listing Photographs</h3>
                <p>
                  Upload up to ten clear photographs. Maximum 5MB per
                  photograph. Images are automatically compressed before saving.
                </p>
              </div>

              <label htmlFor="listing-photos">Choose Photographs</label>

              <input
                id="listing-photos"
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
                disabled={processingPhotos || photos.length >= MAX_PHOTOS}
              />

              <p className="curator-photo-count">
                {photos.length} of {MAX_PHOTOS} photographs selected
              </p>

              {processingPhotos && <p>Preparing your photographs...</p>}

              {photoError && (
                <p className="curator-photo-error">{photoError}</p>
              )}

              {photos.length > 0 && (
                <div className="curator-photo-preview-grid">
                  {photos.map((photo, index) => (
                    <div
                      className="curator-photo-preview"
                      key={`${photo.name}-${index}`}
                    >
                      <img src={photo.src} alt={photo.name} />

                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        aria-label={`Remove ${photo.name}`}
                      >
                        ×
                      </button>

                      <small>{photo.name}</small>
                    </div>
                  ))}
                </div>
              )}

              <div className="curator-removal-warning">
                Your listing will be marked Pending Verification. It will not
                become publicly available until ÉLAN HOMES reviews and approves
                it.
              </div>

              <button
                type="submit"
                className="curator-modal-submit"
                disabled={processingPhotos}
              >
                {processingPhotos
                  ? "PREPARING PHOTOGRAPHS..."
                  : "SUBMIT LISTING FOR REVIEW"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT LISTING MODAL */}
      {modalType === "edit" && selectedListing && (
        <div className="curator-listing-modal-overlay">
          <div className="curator-listing-modal">
            <button
              type="button"
              className="curator-listing-modal-close"
              onClick={closeModal}
              aria-label="Close"
            >
              ×
            </button>

            <span className="curator-modal-eyebrow">LISTING MANAGEMENT</span>

            <h2>Request Listing Update</h2>

            <p>
              Submit your proposed changes and photographs. Your existing
              listing will remain unchanged until ÉLAN HOMES verifies and
              approves the update.
            </p>

            <form onSubmit={submitUpdateRequest}>
              <label htmlFor="listing-title">Listing Title</label>

              <input
                id="listing-title"
                name="title"
                value={editForm.title}
                onChange={handleEditChange}
                required
              />

              <label htmlFor="listing-location">Location</label>

              <input
                id="listing-location"
                name="location"
                value={editForm.location}
                onChange={handleEditChange}
                required
              />

              <label htmlFor="listing-price">Price</label>

              <input
                id="listing-price"
                name="price"
                type="number"
                min="1"
                value={editForm.price}
                onChange={handleEditChange}
                required
              />

              <label htmlFor="listing-description">Description</label>

              <textarea
                id="listing-description"
                name="description"
                value={editForm.description}
                onChange={handleEditChange}
                rows={5}
              />

              {/* EDIT LISTING PHOTO MANAGEMENT */}
              <div className="curator-form-divider">
                <h3>Manage Listing Photographs</h3>
                <p>
                  Remove existing photographs or add new ones. You can submit up
                  to ten photographs in total.
                </p>
              </div>

              <label htmlFor="edit-listing-photos">Add Photographs</label>

              <input
                id="edit-listing-photos"
                type="file"
                accept="image/*"
                multiple
                onChange={handleEditPhotoChange}
                disabled={
                  processingEditPhotos || editPhotos.length >= MAX_PHOTOS
                }
              />

              <p className="curator-photo-count">
                {editPhotos.length} of {MAX_PHOTOS} photographs selected
              </p>

              {processingEditPhotos && <p>Preparing your photographs...</p>}

              {editPhotoError && (
                <p className="curator-photo-error">{editPhotoError}</p>
              )}

              {editPhotos.length > 0 && (
                <div className="curator-photo-preview-grid">
                  {editPhotos.map((photo, index) => (
                    <div
                      className="curator-photo-preview"
                      key={`${photo.name}-${index}`}
                    >
                      <img src={photo.src} alt={photo.name} />

                      <button
                        type="button"
                        onClick={() => removeEditPhoto(index)}
                        aria-label={`Remove ${photo.name}`}
                      >
                        ×
                      </button>

                      <small>{photo.name}</small>
                    </div>
                  ))}
                </div>
              )}

              {editPhotos.length === 0 && (
                <p className="curator-photo-error">
                  At least one photograph is required.
                </p>
              )}

              <div className="curator-removal-warning">
                Your proposed changes and photographs will be sent as an update
                request. The existing listing will not change until ÉLAN HOMES
                approves the request.
              </div>

              <button
                type="submit"
                className="curator-modal-submit"
                disabled={processingEditPhotos}
              >
                {processingEditPhotos
                  ? "PREPARING PHOTOGRAPHS..."
                  : "SUBMIT FOR VERIFICATION"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REMOVAL REQUEST MODAL */}
      {modalType === "remove" && selectedListing && (
        <div className="curator-listing-modal-overlay">
          <div className="curator-listing-modal">
            <button
              type="button"
              className="curator-listing-modal-close"
              onClick={closeModal}
              aria-label="Close"
            >
              ×
            </button>

            <span className="curator-modal-eyebrow">LISTING MANAGEMENT</span>

            <h2>Request Listing Removal</h2>

            <p>
              You are requesting the removal of{" "}
              <strong>{selectedListing.title}</strong>. ÉLAN HOMES will review
              your request before removing the listing from public view.
            </p>

            <form onSubmit={submitRemovalRequest}>
              <label htmlFor="removal-reason">Reason for removal</label>

              <select
                id="removal-reason"
                value={removalReason}
                onChange={(event) => setRemovalReason(event.target.value)}
                required
              >
                <option value="">Select a reason</option>
                <option value="Property or land sold">
                  Property or land sold
                </option>
                <option value="Owner withdrew the listing">
                  Owner withdrew the listing
                </option>
                <option value="No longer available">No longer available</option>
                <option value="Property unavailable for stays">
                  Property unavailable for stays
                </option>
                <option value="Incorrect listing information">
                  Incorrect listing information
                </option>
                <option value="Other">Other</option>
              </select>

              <label htmlFor="removal-note">Additional information</label>

              <textarea
                id="removal-note"
                value={removalNote}
                onChange={(event) => setRemovalNote(event.target.value)}
                rows={4}
                placeholder="Explain anything else ÉLAN HOMES should know..."
              />

              <div className="curator-removal-warning">
                Submitting this request does not immediately delete your
                listing. ÉLAN HOMES must review and confirm the removal.
              </div>

              <button
                type="submit"
                className="curator-modal-submit curator-modal-danger"
              >
                SUBMIT REMOVAL REQUEST
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SUCCESS MODAL */}
      {modalType === "success" && (
        <div className="curator-listing-modal-overlay">
          <div className="curator-listing-modal curator-listing-success">
            <span className="curator-modal-eyebrow">ÉLAN HOMES</span>

            <h2>Submission Received</h2>

            <p>{message}</p>

            <button
              type="button"
              className="curator-modal-submit"
              onClick={closeModal}
            >
              CONTINUE
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default CuratorListings;
