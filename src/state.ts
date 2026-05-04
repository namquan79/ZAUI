import { atom } from "jotai";
import {
  atomFamily,
  atomWithDefault,
  atomWithLazy,
  atomWithRefresh,
  atomWithReset,
  loadable,
} from "jotai/utils";
import {
  Article,
  AvailableTimeSlots,
  Booking,
  Department,
  DepartmentGroup,
  Doctor,
  Feedback,
  Inquiry,
  Invoice,
  Service,
  SymptomDescription,
  TimeSlot,
} from "./types";
import {
  mock7DaysTimeSlots,
  mockDoctors,
  mockBookings,
  mockServices,
  mockInvoices,
  mockArticles,
  mockDepartments,
  mockDepartmentGroups,
  mockSymptoms,
  mockFeedbackCategories,
} from "./utils/mock";
import { getUserInfo } from "zmp-sdk";
import { toLowerCaseNonAccentVietnamese, wait } from "./utils/miscellaneous";
import { NotifiableError } from "./utils/errors";

/**
 * Listings
 */
const parseDoctorApiResult = (data: any[]): Doctor[] => {
  return data.map((item, index) => ({
    id: index + 1,
    name: item.Name || "",
    title: item.Degrees || item.Speciality || "",
    languages: "",
    specialties: item.Speciality || "",
    image: item.Image
      ? `data:image/png;base64,${item.Image}`
      : "",
    isAvailable: true,
  }));
};

export const servicesState = atom<Promise<Service[]>>(mockServices);

const DOCTOR_API_URL =
  "http://apispa.benhvienthanhphovinh.vn/api/DoctorProfile/Get";

export const doctorsState = atom(async () => {
  try {
    const response = await fetch(DOCTOR_API_URL, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Doctor API responded with ${response.status}`);
    }

    const json = await response.json();
    const doctors = parseDoctorApiResult(Array.isArray(json) ? json : []);

    if (doctors.length === 0) {
      return await mockDoctors();
    }

    return doctors;
  } catch (error) {
    console.error("Failed to load doctor API, using mock data:", error);
    return await mockDoctors();
  }
});

export const availableTimeSlotsState =
  atom<Promise<AvailableTimeSlots[]>>(mock7DaysTimeSlots);

const NEWS_API_URL =
  "https://apispa.bvtp.vn/api/SPAPost/GetPaging?languageCode=vi&pageIndex=1&numberInPage=4&priority=1&categoryId=10";

const formatRelativeDate = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays <= 0) return "Hôm nay";
  if (diffDays === 1) return "Hôm qua";
  if (diffDays < 30) return `${diffDays} ngày trước`;
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
};

const parseNewsFromApi = (xmlText: string): Article[] => {
  try {
    if (typeof window === "undefined") return [];

    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, "application/xml");

    if (xml.documentElement.nodeName === "parsererror") {
      console.error("XML parse error:", xml.documentElement.textContent);
      return [];
    }

    const items = Array.from(xml.getElementsByTagName("PostListViewModel"));
    console.log("Found items:", items.length);

    return items
      .map((item) => {
        const getText = (tag: string) =>
          item.getElementsByTagName(tag)[0]?.textContent?.trim() ?? "";

        const id = getText("Id");
        const title = getText("TitleTran") || getText("Title");

        if (!id || !title) return null;

        const rawImage = getText("Image").replace(/\\/g, "/");
        const image = rawImage.startsWith("http")
          ? rawImage
          : rawImage
            ? `https://cms.bvtp.vn/${rawImage.replace(/^\/?/, "")}`
            : "";

        const publishedText = getText("PublishDate") || getText("CreatedDate");
        const publishDate = publishedText ? new Date(publishedText) : new Date();

        return {
          id: Number(id),
          title,
          description: getText("DescriptionTrans"),
          category: getText("CategoryName"),
          timeAgo: formatRelativeDate(publishDate),
          image,
          content: item.getElementsByTagName("Detail")[0]?.innerHTML || "",
        };
      })
      .filter((item): item is Article => item !== null);
  } catch (err) {
    console.error("Parse error:", err);
    return [];
  }
};

export const articlesState = atom(async () => {
  console.log("🔄 articlesState triggered, fetching from:", NEWS_API_URL);
  try {
    const response = await fetch(NEWS_API_URL, {
      method: "GET",
      headers: {
        Accept: "application/xml, text/xml",
      },
    });

    console.log("✅ API response status:", response.status);

    if (!response.ok) {
      throw new Error(`News API responded with ${response.status}`);
    }

    const text = await response.text();
    console.log("📄 API response length:", text.length, "bytes");

    const articles = parseNewsFromApi(text);
    console.log("✨ Parsed articles:", articles.length, articles);

    if (!articles.length) {
      console.warn("⚠️ No news items from API, using mock");
      return await mockArticles();
    }

    console.log("✅ Using REAL API data");
    return articles;
  } catch (error) {
    console.error("❌ Failed to load real news API:", error);
    const mock = await mockArticles();
    console.log("Using mock data, count:", mock.length);
    return mock;
  }
});

export const departmentGroupsState =
  atom<Promise<DepartmentGroup[]>>(mockDepartmentGroups);

export const departmentsState = atom<Promise<Department[]>>(mockDepartments);

export const schedulesState = atom<Promise<Booking[]>>(mockBookings);

export const invoicesState = atom<Promise<Invoice[]>>(mockInvoices);

export const symptomsState = atom<Promise<string[]>>(mockSymptoms);

export const feedbackCategoriesState = atom<Promise<string[]>>(
  mockFeedbackCategories
);

/**
 * Details
 */
export const serviceByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const services = await get(servicesState);
    return services.find((service) => service.id === id);
  })
);

export const departmentByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const departments = await get(departmentsState);
    return departments.find((dep) => dep.id === id);
  })
);

export const scheduleByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const schedules = await get(schedulesState);
    return schedules.find((s) => s.id === id);
  })
);

export const newsByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const articles = await get(articlesState);
    return articles.find((news) => news.id === id);
  })
);

/**
 * Heavily computed values
 */
export const departmentHierarchyState = atom(async (get) => {
  const [groups, deps] = await Promise.all([
    get(departmentGroupsState),
    get(departmentsState),
  ]);

  return groups.map((group) => ({
    ...group,
    subDepartments: deps.filter((dep) => dep.groupId === group.id),
  }));
});

export const searchResultState = atomFamily((keyword: string) =>
  loadable(
    atom(async (get) => {
      await wait(1500);
      const [doctors, departments, news] = await Promise.all([
        get(doctorsState),
        get(departmentsState),
        get(articlesState),
      ]);
      const normalizedKeyword = toLowerCaseNonAccentVietnamese(keyword);
      return {
        doctors: doctors.filter(
          (d) =>
            toLowerCaseNonAccentVietnamese(d.name).includes(
              normalizedKeyword
            ) ||
            toLowerCaseNonAccentVietnamese(d.specialties).includes(
              normalizedKeyword
            )
        ),
        departments: departments.filter((d) =>
          toLowerCaseNonAccentVietnamese(d.name).includes(normalizedKeyword)
        ),
        news: news.filter(
          (n) =>
            toLowerCaseNonAccentVietnamese(n.title).includes(
              normalizedKeyword
            ) ||
            toLowerCaseNonAccentVietnamese(n.category).includes(
              normalizedKeyword
            )
        ),
      };
    })
  )
);

export const userState = atomWithRefresh(() => {
  return getUserInfo({
    avatarType: "normal",
  }).catch(() => {
    throw new NotifiableError(
      "Vui lòng cho phép truy cập tên và ảnh đại diện!"
    );
  });
});

/**
 * Forms
 */
export const symptomFormState = atomWithReset<SymptomDescription>({
  symptoms: [],
  description: "",
  images: [],
});

export const bookingFormState = atomWithReset<{
  slot?: TimeSlot;
  doctor?: Doctor;
  department?: Department;
  symptoms: string[];
  description: string;
  images: string[];
}>({
  symptoms: [],
  description: "",
  images: [] as string[],
});

export const askFormState = atomWithReset<Inquiry>({
  symptoms: [],
  description: "",
  images: [],
});

export const feedbackFormState = atomWithReset<Feedback>({
  title: "",
  description: "",
  images: [],
  category: "",
});

/**
 * Miscellaenous
 */
export const customTitleState = atom("");
