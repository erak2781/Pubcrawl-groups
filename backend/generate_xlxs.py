def convert_string_time(time: str):
    res = time.split(":")
    return int(res[0]), int(res[1]) 

def find_hour(time: list):
    if time[1] >= 60:
        time[0] += time[1] // 60
        time[1] = time[1] % 60
    time[0] = time[0] % 24
    return time


def format_timetable(time_table: list):
    formated_table = []
    i = 0
    while(i < len(time_table) - 1):
        formated_table.append((time_table[i], time_table[i + 1]))
        i += 2
    formated_table.append(time_table[-1])
    return formated_table

def calculate_stop_interval(start_time: str, end_time: str, num_stops: int, 
                            walk_time: int):

    start_hour, start_min = convert_string_time(start_time)
    end_hour, end_min = convert_string_time(end_time)

    total_time = ((end_hour - start_hour) * 60) + (end_min - start_min)
    if total_time <= 0:
        total_time += 24 * 60

    total_time = total_time - (walk_time * num_stops)

    interval_time = round(total_time / num_stops)

    return interval_time


def build_time_table_list(start_time: str, end_time: str, num_stops: int,
                          walk_time: int):

    interval_time = calculate_stop_interval(start_time, end_time, num_stops, walk_time)

    time_table = [list(convert_string_time(start_time))]

    end_time_h = convert_string_time(end_time)[0]

    new_time = [0, 0]
    for x in range(num_stops*2):
        if x % 2 == 0:
            new_time = time_table[-1].copy()
            new_time[1] += interval_time

            time_table.append(find_hour(new_time))
        else:
            new_time = time_table[-1].copy()
            new_time[1] += walk_time

            time_table.append(find_hour(new_time))
        

        
    return format_timetable(time_table)



if __name__ == "__main__":
    print(build_time_table_list("18:00", "22:00", 4, 10))









