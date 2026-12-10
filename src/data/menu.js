const text = (ru, kz, en) => ({ ru, kz, en });
const names = [
  ["main", "Основные блюда", "Негізгі тағамдар", "Main dishes"],
  ["hot", "Горячие блюда", "Ыстық тағамдар", "Hot dishes"],
  ["salads", "Салаты", "Салаттар", "Salads"],
  ["cold", "Холодные блюда", "Салқын тағамдар", "Cold dishes"],
  ["pasta", "Паста", "Паста", "Pasta"],
  ["sharing", "На компанию", "Ортақ тағамдар", "To share"],
  ["desserts", "Десерты", "Десерттер", "Desserts"],
  ["coffee", "Кофе", "Кофе", "Coffee"],
  ["tea", "Чай", "Шай", "Tea"],
  ["lemonade", "Лимонады", "Лимонадтар", "Lemonades"],
  ["soft", "Безалкогольные напитки", "Алкогольсіз сусындар", "Soft drinks"],
  ["cocktails", "Коктейли", "Коктейльдер", "Cocktails"],
  ["other", "Другие напитки", "Басқа сусындар", "Other drinks"],
];
export const menuTypes = [
  { id: "food", name: text("Основное меню", "Негізгі мәзір", "Food menu") },
  { id: "bar", name: text("Барное меню", "Бар мәзірі", "Bar menu") },
];
export const categories = names.map(([id, ru, kz, en], index) => ({
  id,
  type: index < 7 ? "food" : "bar",
  name: text(ru, kz, en),
}));
export const dishes = categories.flatMap((category, index) =>
  [0, 1, 2].map((offset) => {
    const number = String(index * 3 + offset + 1).padStart(2, "0");
    return {
      id: `item-${number}`,
      category: category.id,
      name: text(`Блюдо №${number}`, `Тағам №${number}`, `Dish No. ${number}`),
      description: text(
        "Краткое описание блюда",
        "Тағамның қысқаша сипаттамасы",
        "A short dish description",
      ),
      ingredients: text(
        "Демонстрационный состав",
        "Демонстрациялық құрамы",
        "Demonstration ingredients",
      ),
      price: 2400 + index * 100 + offset * 500,
      image: "",
      weight: "",
      allergens: null,
    };
  }),
);
export const promotions = [];
