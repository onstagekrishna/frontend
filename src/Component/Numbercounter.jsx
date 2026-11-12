
import { useEffect, useState } from "react";
import "./Numbercounter.css";

function Counter({ target, suffix }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime = null;
    let animationFrame;
    const duration = 2000;

    const animate = (timestamp) => {
      if (startTime === null) startTime = timestamp;

      const progress = Math.min(
        (timestamp - startTime) / duration,
        1
      );

      const easedProgress = 1 - Math.pow(1 - progress, 4);

      setCount(Math.floor(easedProgress * target));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(target);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [target]);

  return (
    <span className="number-counter-value">
      {count.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

const counterData = [
  {
    id: 1,
    target: 500,
    suffix: "K+",
    label: "Satisfied Customers",
  },
  {
    id: 2,
    target: 1,
    suffix: "M+",
    label: "Orders Completed",
  },
  {
    id: 3,
    target: 5,
    suffix: "K+",
    label: "Products",
  },
  {
    id: 4,
    target: 30,
    suffix: " Years+",
    label: "For Musicians",
  },
];

function Numbercounter() {
  return (
    <section className="number-counter-section">
      <div className="number-counter-container">
        <div className="number-counter-wrapper">
          {counterData.map((item, index) => (
            <div className="number-counter-item" key={item.id}>
              <Counter
                target={item.target}
                suffix={item.suffix}
              />

              <p>{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Numbercounter;
