/**
 * 주휴수당 계산기 - 계산 로직
 *
 * 근거 법령:
 * - 근로기준법 제55조 (휴일)
 * - 근로기준법 제18조 3항 (주 15시간 미만 근로자 적용 제외)
 *
 * 2026년 최저시급: 10,320원 (고용노동부 고시)
 */

const WeeklyAllowanceCalculator = (function() {
    'use strict';

    // 연도별 최저시급 데이터
    const MINIMUM_WAGE = {
        2026: 10320,
        2025: 10030,
        2024: 9860,
        2023: 9620,
        2022: 9160,
        2021: 8720,
        2020: 8590
    };

    // 현재 연도의 최저시급
    const CURRENT_YEAR = new Date().getFullYear();
    const CURRENT_MINIMUM_WAGE = MINIMUM_WAGE[CURRENT_YEAR] || MINIMUM_WAGE[2026];

    // 수습 적용 비율 (90%)
    const PROBATION_RATE = 0.9;

    // 월 평균 주수 (365 / 12 / 7)
    const WEEKS_PER_MONTH = 4.345;

    // 주휴수당 지급 최소 근무시간
    const MIN_HOURS_FOR_ALLOWANCE = 15;

    // 주 기준 근무시간
    const STANDARD_WEEKLY_HOURS = 40;

    // 주휴일 유급시간
    const PAID_HOLIDAY_HOURS = 8;

    /**
     * 주휴수당 계산
     * @param {number} hourlyWage - 시급 (원)
     * @param {number} weeklyHours - 주 근무시간
     * @returns {Object} 계산 결과
     */
    function calculate(hourlyWage, weeklyHours) {
        // 입력값 검증
        if (!hourlyWage || hourlyWage <= 0) {
            return createErrorResult('시급을 입력해주세요.');
        }

        if (!weeklyHours || weeklyHours <= 0) {
            return createErrorResult('근무시간을 입력해주세요.');
        }

        // 주 15시간 미만 체크
        if (weeklyHours < MIN_HOURS_FOR_ALLOWANCE) {
            return {
                isEligible: false,
                weeklyHours: weeklyHours,
                hourlyWage: hourlyWage,
                weeklyAllowance: 0,
                monthlyAllowance: 0,
                hoursNeeded: MIN_HOURS_FOR_ALLOWANCE - weeklyHours,
                message: `주 ${MIN_HOURS_FOR_ALLOWANCE}시간 이상 근무해야 주휴수당을 받을 수 있습니다.`
            };
        }

        // 주휴수당 계산: (주 근무시간 / 40) × 8 × 시급
        // 단, 주 40시간 이상인 경우 최대 8시간분
        const effectiveHours = Math.min(weeklyHours, STANDARD_WEEKLY_HOURS);
        const paidHours = (effectiveHours / STANDARD_WEEKLY_HOURS) * PAID_HOLIDAY_HOURS;
        const weeklyAllowance = Math.round(paidHours * hourlyWage);
        const monthlyAllowance = Math.round(weeklyAllowance * WEEKS_PER_MONTH);

        return {
            isEligible: true,
            weeklyHours: weeklyHours,
            hourlyWage: hourlyWage,
            paidHours: paidHours,
            weeklyAllowance: weeklyAllowance,
            monthlyAllowance: monthlyAllowance,
            yearlyAllowance: monthlyAllowance * 12,
            calculation: {
                formula: `(${effectiveHours}시간 / ${STANDARD_WEEKLY_HOURS}시간) × ${PAID_HOLIDAY_HOURS}시간 × ${formatCurrency(hourlyWage)}원`,
                paidHoursText: `${paidHours.toFixed(1)}시간`,
                weeklyText: `${paidHours.toFixed(1)}시간 × ${formatCurrency(hourlyWage)}원 = ${formatCurrency(weeklyAllowance)}원`
            }
        };
    }

    /**
     * 시급에 주휴수당 포함 여부 역산
     * 실제 시급 = 표기 시급 × (40 / 48.7) (주 40시간 기준)
     * 주휴포함 시급 = 실제 시급 × (48.7 / 40)
     *
     * @param {number} displayedWage - 표기된 시급
     * @param {number} weeklyHours - 주 근무시간
     * @returns {Object} 분석 결과
     */
    function analyzeWage(displayedWage, weeklyHours) {
        if (!displayedWage || displayedWage <= 0) {
            return createErrorResult('시급을 입력해주세요.');
        }

        const effectiveHours = Math.min(weeklyHours || STANDARD_WEEKLY_HOURS, STANDARD_WEEKLY_HOURS);

        // 주휴시간 계산
        const paidHolidayHours = (effectiveHours / STANDARD_WEEKLY_HOURS) * PAID_HOLIDAY_HOURS;

        // 총 유급시간 (근무시간 + 주휴시간)
        const totalPaidHours = effectiveHours + paidHolidayHours;

        // 주휴 포함 시 환산 비율
        const conversionRate = totalPaidHours / effectiveHours;

        // 주휴 미포함 실제 시급 (표기 시급이 주휴 포함이라면)
        const actualWageIfIncluded = Math.round(displayedWage / conversionRate);

        // 주휴 포함 시급 (표기 시급이 주휴 미포함이라면)
        const wageWithAllowance = Math.round(displayedWage * conversionRate);

        // 최저시급 비교
        const currentMinWage = CURRENT_MINIMUM_WAGE;
        const isAboveMinimum = displayedWage >= currentMinWage;
        const isActualAboveMinimum = actualWageIfIncluded >= currentMinWage;

        return {
            displayedWage: displayedWage,
            weeklyHours: effectiveHours,

            // 표기 시급이 주휴 미포함이라고 가정
            withoutAllowance: {
                hourlyWage: displayedWage,
                wageWithAllowance: wageWithAllowance,
                isAboveMinimum: isAboveMinimum,
                weeklyTotal: displayedWage * effectiveHours,
                weeklyWithAllowance: displayedWage * totalPaidHours
            },

            // 표기 시급이 주휴 포함이라고 가정
            withAllowance: {
                displayedWage: displayedWage,
                actualHourlyWage: actualWageIfIncluded,
                isActualAboveMinimum: isActualAboveMinimum,
                weeklyTotal: displayedWage * effectiveHours
            },

            minimumWage: {
                year: CURRENT_YEAR,
                wage: currentMinWage,
                withAllowance: Math.round(currentMinWage * conversionRate)
            },

            conversionRate: conversionRate
        };
    }

    /**
     * 월급에서 주휴수당 분리 계산
     * @param {number} monthlyWage - 월급
     * @param {number} weeklyHours - 주 근무시간
     * @returns {Object} 분석 결과
     */
    function calculateFromMonthly(monthlyWage, weeklyHours) {
        if (!monthlyWage || monthlyWage <= 0) {
            return createErrorResult('월급을 입력해주세요.');
        }

        const effectiveHours = Math.min(weeklyHours || STANDARD_WEEKLY_HOURS, STANDARD_WEEKLY_HOURS);
        const paidHolidayHours = (effectiveHours / STANDARD_WEEKLY_HOURS) * PAID_HOLIDAY_HOURS;
        const totalPaidHours = effectiveHours + paidHolidayHours;

        // 월 총 유급시간 (주당 유급시간 × 월평균 주수)
        const monthlyPaidHours = totalPaidHours * WEEKS_PER_MONTH;

        // 시급 역산
        const hourlyWage = Math.round(monthlyWage / monthlyPaidHours);

        // 주휴수당 계산
        const weeklyAllowance = Math.round(paidHolidayHours * hourlyWage);
        const monthlyAllowance = Math.round(weeklyAllowance * WEEKS_PER_MONTH);

        return {
            monthlyWage: monthlyWage,
            weeklyHours: effectiveHours,
            calculatedHourlyWage: hourlyWage,
            weeklyAllowance: weeklyAllowance,
            monthlyAllowance: monthlyAllowance,
            baseWageOnly: monthlyWage - monthlyAllowance,
            breakdown: {
                monthlyPaidHours: monthlyPaidHours.toFixed(1),
                workHoursPerMonth: (effectiveHours * WEEKS_PER_MONTH).toFixed(1),
                paidHolidayHoursPerMonth: (paidHolidayHours * WEEKS_PER_MONTH).toFixed(1)
            }
        };
    }

    /**
     * 에러 결과 객체 생성
     */
    function createErrorResult(message) {
        return {
            isEligible: false,
            error: true,
            message: message
        };
    }

    /**
     * 숫자 포맷팅 (천단위 콤마)
     */
    function formatCurrency(number) {
        return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    /**
     * 현재 연도의 최저시급 반환
     */
    function getMinimumWage(year) {
        return MINIMUM_WAGE[year] || MINIMUM_WAGE[CURRENT_YEAR] || MINIMUM_WAGE[2026];
    }

    /**
     * 수습 시급 계산
     */
    function getProbationWage(year) {
        const minWage = getMinimumWage(year);
        return Math.round(minWage * PROBATION_RATE);
    }

    /**
     * 모든 연도의 최저시급 데이터 반환
     */
    function getAllMinimumWages() {
        return { ...MINIMUM_WAGE };
    }

    /**
     * 상수 반환
     */
    function getConstants() {
        return {
            MIN_HOURS_FOR_ALLOWANCE,
            STANDARD_WEEKLY_HOURS,
            PAID_HOLIDAY_HOURS,
            WEEKS_PER_MONTH,
            PROBATION_RATE,
            CURRENT_YEAR,
            CURRENT_MINIMUM_WAGE
        };
    }

    // Public API
    return {
        calculate,
        analyzeWage,
        calculateFromMonthly,
        getMinimumWage,
        getProbationWage,
        getAllMinimumWages,
        getConstants,
        formatCurrency
    };
})();

// Node.js 환경 지원 (테스트용)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WeeklyAllowanceCalculator;
}
